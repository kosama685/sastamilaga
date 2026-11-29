<?php
defined( 'ABSPATH' ) || exit;

/**
 * Daily spin wheel.
 *
 * The browser animates; the server decides. Weights live here (and can be
 * overridden by the sm_bridge_settings option) so a customer who edits the JS
 * changes nothing about which prize they receive.
 */
class SM_Bridge_Spin {

	/** id => [ label, points, weight, kind ] */
	const SEGMENTS = [
		[ 'id' => 'try_again',  'label' => 'Try again tomorrow', 'points' => 0,   'weight' => 260, 'kind' => 'none' ],
		[ 'id' => 'p10',        'label' => '10 points',          'points' => 10,  'weight' => 300, 'kind' => 'points' ],
		[ 'id' => 'p25',        'label' => '25 points',          'points' => 25,  'weight' => 210, 'kind' => 'points' ],
		[ 'id' => 'p50',        'label' => '50 points',          'points' => 50,  'weight' => 120, 'kind' => 'points' ],
		[ 'id' => 'p100',       'label' => '100 points',         'points' => 100, 'weight' => 70,  'kind' => 'points' ],
		[ 'id' => 'p250',       'label' => '250 points',         'points' => 250, 'weight' => 30,  'kind' => 'points' ],
		[ 'id' => 'free_ship',  'label' => 'Free shipping',      'points' => 0,   'weight' => 8,   'kind' => 'coupon' ],
		[ 'id' => 'p1000',      'label' => '1000 points',        'points' => 1000, 'weight' => 2,  'kind' => 'points' ],
	];

	const MAX_SPINS_PER_DAY = 1;
	const MIN_INTERVAL_MS   = 2000;

	public static function segments(): array {
		$override = sm_bridge_setting( 'spin_segments' );
		return is_array( $override ) && $override ? $override : self::SEGMENTS;
	}

	/**
	 * Pure weighted pick. Kept separate and free of WordPress so it can be
	 * unit tested: given the same roll, it always returns the same index.
	 */
	public static function pick_index( array $weights, int $roll ): int {
		$total = array_sum( $weights );
		if ( $total <= 0 ) {
			return 0;
		}
		$roll = $roll % $total;
		$acc  = 0;
		foreach ( array_values( $weights ) as $i => $w ) {
			$acc += (int) $w;
			if ( $roll < $acc ) {
				return $i;
			}
		}
		return count( $weights ) - 1;
	}

	public static function spins_used_today( int $user_id, string $channel = 'daily' ): int {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'spins' );
		return (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT COUNT(*) FROM {$table} WHERE user_id = %d AND channel = %s AND spin_date = %s",
			$user_id,
			$channel,
			current_time( 'Y-m-d' )
		) );
	}

	public static function config() {
		$user_id  = get_current_user_id();
		$used     = $user_id ? self::spins_used_today( $user_id ) : 0;
		$segments = array_map( static function ( $s ) {
			return [
				'id'     => $s['id'],
				'label'  => $s['label'],
				'points' => (int) $s['points'],
				'kind'   => $s['kind'],
			];
		}, self::segments() );

		$res = rest_ensure_response( [
			'segments'   => $segments,
			'spins_left' => max( 0, self::MAX_SPINS_PER_DAY - $used ),
			'max_spins'  => self::MAX_SPINS_PER_DAY,
			'cost'       => (int) sm_bridge_setting( 'spin_cost', 0 ),
			'rules'      => 'One spin per day per channel. The prize is drawn on our server.',
		] );
		$res->header( 'Cache-Control', 'private, max-age=10' );
		return $res;
	}

	public static function claim( WP_REST_Request $req ) {
		global $wpdb;
		$user_id = get_current_user_id();
		$channel = sanitize_key( (string) ( $req->get_param( 'channel' ) ?: 'daily' ) );

		$limited = SM_Bridge_Rate_Limit::hit( 'spin_claim', 10, HOUR_IN_SECONDS );
		if ( is_wp_error( $limited ) ) {
			return $limited;
		}

		if ( self::spins_used_today( $user_id, $channel ) >= self::MAX_SPINS_PER_DAY ) {
			return new WP_Error( 'sm_spin_used', 'You have already spun today. Come back tomorrow.', [ 'status' => 409 ] );
		}

		$segments = self::segments();
		$weights  = array_map( static fn( $s ) => (int) $s['weight'], $segments );
		$index    = self::pick_index( $weights, random_int( 0, max( 0, array_sum( $weights ) - 1 ) ) );
		$prize    = $segments[ $index ];

		$table = SM_Bridge_DB::table( 'spins' );
		$ok    = $wpdb->insert(
			$table,
			[
				'user_id'   => $user_id,
				'channel'   => substr( $channel, 0, 24 ),
				'result_id' => substr( (string) $prize['id'], 0, 48 ),
				'points'    => (int) $prize['points'],
				'cost_points' => (int) sm_bridge_setting( 'spin_cost', 0 ),
				'spin_date' => current_time( 'Y-m-d' ),
				'ip_hash'   => hash( 'sha256', 'sm-spin:' . ( $_SERVER['REMOTE_ADDR'] ?? '' ) . ':' . current_time( 'Y-m-d' ) ),
				'created_at' => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%d', '%d', '%s', '%s', '%s' ]
		);

		if ( ! $ok ) {
			// The UNIQUE(user_id, channel, spin_date) key is the real defence:
			// a double-click or a second tab loses here, not in JavaScript.
			return new WP_Error( 'sm_spin_race', 'A spin is already recorded for today.', [ 'status' => 409 ] );
		}

		$spin_id = (int) $wpdb->insert_id;
		$balance = SM_Bridge_Ledger::balance( $user_id );

		if ( (int) $prize['points'] > 0 ) {
			SM_Bridge_Ledger::add( [
				'user_id'         => $user_id,
				'event_type'      => 'spin',
				'points'          => (int) $prize['points'],
				'order_id'        => null,
				'ref_id'          => (string) $prize['id'],
				'reason_code'     => 'daily_spin',
				'note'            => 'Spin #' . $spin_id . ' (' . $channel . ')',
				'idempotency_key' => 'spin:' . $spin_id,
			] );
			$balance = SM_Bridge_Ledger::balance( $user_id );
		}

		$res = rest_ensure_response( [
			'spin_id'    => $spin_id,
			'index'      => $index,          // the wheel animates to this segment
			'prize'      => [
				'id'     => $prize['id'],
				'label'  => $prize['label'],
				'points' => (int) $prize['points'],
				'kind'   => $prize['kind'],
			],
			'balance'    => $balance,
			'spins_left' => max( 0, self::MAX_SPINS_PER_DAY - self::spins_used_today( $user_id, $channel ) ),
		] );
		$res->header( 'Cache-Control', 'no-store' );
		return $res;
	}
}
