<?php
defined( 'ABSPATH' ) || exit;

/**
 * Points ledger.
 *
 * Points are never a number in usermeta that anyone can add to. The balance is
 * the sum of an append-only ledger, so every dispute is auditable and every bug
 * is reversible with a reversal row.
 */
class SM_Bridge_Ledger {

	const POINTS_PER_UNIT  = 100; // Rs 100 of goods = 1 base point.
	const POINT_VALUE      = 1;   // 1 point = Rs 1 when redeemed.
	const MAX_REDEEM_RATIO = 0.3; // A redemption may not exceed 30% of goods.
	const MIN_REDEEM       = 100;

	const LEVELS = [
		[ 'key' => 'bronze',   'label' => 'Bronze',   'min' => 0,      'multiplier' => 1.00 ],
		[ 'key' => 'silver',   'label' => 'Silver',   'min' => 50000,  'multiplier' => 1.25 ],
		[ 'key' => 'gold',     'label' => 'Gold',     'min' => 150000, 'multiplier' => 1.50 ],
		[ 'key' => 'platinum', 'label' => 'Platinum', 'min' => 400000, 'multiplier' => 2.00 ],
	];

	/* ---------- locking ---------- */

	/**
	 * Per-user advisory lock. Two concurrent credits for the same user are
	 * serialised here instead of racing on the same balance read.
	 */
	private static function lock( string $name, int $timeout = 3 ): bool {
		global $wpdb;
		return '1' === (string) $wpdb->get_var( $wpdb->prepare( 'SELECT GET_LOCK(%s, %d)', $name, $timeout ) );
	}

	private static function unlock( string $name ): void {
		global $wpdb;
		$wpdb->query( $wpdb->prepare( 'SELECT RELEASE_LOCK(%s)', $name ) );
	}

	/* ---------- pure maths (unit tested in bridge/tests) ---------- */

	public static function level_for_spend( int $lifetime_spent ): array {
		$current = self::LEVELS[0];
		foreach ( self::LEVELS as $level ) {
			if ( $lifetime_spent >= $level['min'] ) {
				$current = $level;
			}
		}
		return $current;
	}

	public static function next_level( int $lifetime_spent ): ?array {
		foreach ( self::LEVELS as $level ) {
			if ( $level['min'] > $lifetime_spent ) {
				return $level;
			}
		}
		return null;
	}

	/**
	 * Base points for money actually spent on goods. Shipping, taxes and fees
	 * are excluded because they are not the customer's purchase.
	 */
	public static function points_for_amount( float $goods_amount, int $lifetime_spent = 0 ): int {
		if ( $goods_amount <= 0 ) {
			return 0;
		}
		$base  = (int) floor( $goods_amount / self::POINTS_PER_UNIT );
		$level = self::level_for_spend( $lifetime_spent );
		return (int) round( $base * (float) $level['multiplier'] );
	}

	/** Redemption guard: never against shipping, never more than 30% of goods. */
	public static function max_redeemable( float $goods_subtotal, int $balance ): int {
		$cap = (int) floor( ( $goods_subtotal * self::MAX_REDEEM_RATIO ) / self::POINT_VALUE );
		$max = min( $cap, $balance );
		return $max >= self::MIN_REDEEM ? $max : 0;
	}

	/* ---------- writes ---------- */

	/** @return int|WP_Error ledger row id (the original row id on a replay). */
	public static function add( array $a ) {
		global $wpdb;

		$user_id = (int) ( $a['user_id'] ?? 0 );
		$points  = (int) ( $a['points'] ?? 0 );
		if ( ! $user_id || 0 === $points ) {
			return new WP_Error( 'sm_ledger_bad', 'user_id and a non-zero points value are required.', [ 'status' => 422 ] );
		}

		$table = SM_Bridge_DB::table( 'points_ledger' );
		$idem  = isset( $a['idempotency_key'] ) && '' !== (string) $a['idempotency_key']
			? substr( (string) $a['idempotency_key'], 0, 64 )
			: null;

		// A replay must return the original row, never a second credit.
		if ( $idem ) {
			$existing = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$table} WHERE idempotency_key = %s", $idem ) );
			if ( $existing ) {
				return (int) $existing;
			}
		}

		$lock_name = 'sm_ledger_' . $user_id;
		if ( ! self::lock( $lock_name ) ) {
			return new WP_Error( 'sm_ledger_busy', 'Points are busy right now, please retry.', [ 'status' => 409 ] );
		}

		try {
			$balance = self::balance( $user_id );
			$after   = $balance + $points;
			if ( $after < 0 ) {
				return new WP_Error( 'sm_insufficient_points', 'Not enough points for this redemption.', [ 'status' => 409 ] );
			}

			$inserted = $wpdb->insert(
				$table,
				[
					'user_id'         => $user_id,
					'event_type'      => substr( (string) ( $a['event_type'] ?? 'admin_adjust' ), 0, 32 ),
					'points'          => $points,
					'balance_after'   => $after,
					'order_id'        => isset( $a['order_id'] ) ? (int) $a['order_id'] : null,
					'ref_id'          => isset( $a['ref_id'] ) ? substr( (string) $a['ref_id'], 0, 64 ) : null,
					'reason_code'     => isset( $a['reason_code'] ) ? substr( (string) $a['reason_code'], 0, 64 ) : null,
					'note'            => isset( $a['note'] ) ? substr( (string) $a['note'], 0, 190 ) : null,
					'idempotency_key' => $idem,
					'expires_at'      => $a['expires_at'] ?? null,
					'created_at'      => current_time( 'mysql', true ),
				],
				[ '%d', '%s', '%d', '%d', '%d', '%s', '%s', '%s', '%s', '%s', '%s' ]
			);

			if ( false === $inserted ) {
				// A racing replay landed between the check and the insert.
				if ( $idem ) {
					$existing = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$table} WHERE idempotency_key = %s", $idem ) );
					if ( $existing ) {
						return (int) $existing;
					}
				}
				return new WP_Error( 'sm_ledger_write', 'Points could not be saved.', [ 'status' => 500 ] );
			}

			return (int) $wpdb->insert_id;
		} finally {
			self::unlock( $lock_name );
		}
	}

	public static function balance( int $user_id ): int {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'points_ledger' );
		return (int) $wpdb->get_var( $wpdb->prepare( "SELECT COALESCE(SUM(points),0) FROM {$table} WHERE user_id = %d", $user_id ) );
	}

	public static function lifetime( int $user_id ): array {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'points_ledger' );
		$row   = $wpdb->get_row( $wpdb->prepare(
			"SELECT COALESCE(SUM(CASE WHEN points > 0 THEN points ELSE 0 END),0) AS earned,
			        COALESCE(SUM(CASE WHEN points < 0 THEN points ELSE 0 END),0) AS spent
			 FROM {$table} WHERE user_id = %d",
			$user_id
		) );
		return [
			'earned' => (int) ( $row->earned ?? 0 ),
			'spent'  => (int) ( $row->spent ?? 0 ),
		];
	}

	/* ---------- reads ---------- */

	public static function summary( int $user_id ): array {
		$balance  = self::balance( $user_id );
		$lifetime = self::lifetime( $user_id );
		$spent    = (int) get_user_meta( $user_id, 'sm_lifetime_spent', true );
		$level    = self::level_for_spend( $spent );
		$next     = self::next_level( $spent );

		return [
			'balance'          => $balance,
			'lifetime_earned'  => $lifetime['earned'],
			'lifetime_spent'   => $lifetime['spent'],
			'level'            => $level['key'],
			'level_label'      => $level['label'],
			'multiplier'       => $level['multiplier'],
			'lifetime_spend'   => $spent,
			'next_level'       => $next,
			'next_level_gap'   => $next ? max( 0, $next['min'] - $spent ) : 0,
			'point_value'      => self::POINT_VALUE,
			'min_redeem'       => self::MIN_REDEEM,
			'max_redeem_ratio' => self::MAX_REDEEM_RATIO,
		];
	}

	public static function summary_route() {
		$res = rest_ensure_response( self::summary( get_current_user_id() ) );
		$res->header( 'Cache-Control', 'private, max-age=30, no-store' );
		return $res;
	}

	public static function history_route( WP_REST_Request $req ) {
		global $wpdb;
		$table  = SM_Bridge_DB::table( 'points_ledger' );
		$cursor = (int) $req->get_param( 'cursor' );
		$limit  = min( 50, max( 1, (int) ( $req->get_param( 'limit' ) ?: 20 ) ) );

		$rows = $wpdb->get_results( $wpdb->prepare(
			"SELECT id, event_type, points, balance_after, order_id, note, created_at
			 FROM {$table} WHERE user_id = %d AND id < %d ORDER BY id DESC LIMIT %d",
			get_current_user_id(),
			$cursor ? $cursor : PHP_INT_MAX,
			$limit
		), ARRAY_A );

		$res = rest_ensure_response( [
			'items'       => $rows ?: [],
			'next_cursor' => count( (array) $rows ) === $limit ? (int) end( $rows )['id'] : null,
		] );
		$res->header( 'Cache-Control', 'private, max-age=30' );
		return $res;
	}

	/* ---------- order hooks (called by SM_Bridge_Orders) ---------- */

	public static function credit_order( int $order_id, int $user_id, float $goods_amount ): void {
		$spent  = (int) get_user_meta( $user_id, 'sm_lifetime_spent', true );
		$points = self::points_for_amount( $goods_amount, $spent );
		if ( $points <= 0 ) {
			return;
		}
		self::add( [
			'user_id'         => $user_id,
			'event_type'      => 'order_earn',
			'points'          => $points,
			'order_id'        => $order_id,
			'reason_code'     => 'order_completed',
			'note'            => 'Order #' . $order_id . ' completed',
			'idempotency_key' => 'order:' . $order_id . ':earn',
		] );
	}

	public static function reverse_order( int $order_id, int $user_id, string $why = 'reversal' ): void {
		global $wpdb;
		$table  = SM_Bridge_DB::table( 'points_ledger' );
		$earned = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT COALESCE(SUM(points),0) FROM {$table} WHERE order_id = %d AND user_id = %d AND event_type = 'order_earn'",
			$order_id,
			$user_id
		) );
		if ( $earned <= 0 ) {
			return;
		}
		self::add( [
			'user_id'         => $user_id,
			'event_type'      => 'reversal',
			'points'          => -$earned,
			'order_id'        => $order_id,
			'reason_code'     => $why,
			'note'            => 'Order #' . $order_id . ' reversed (' . $why . ')',
			'idempotency_key' => 'order:' . $order_id . ':reversal',
		] );
	}
}
