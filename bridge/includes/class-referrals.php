<?php
defined( 'ABSPATH' ) || exit;

/**
 * Referrals, share tokens and attribution.
 *
 * Attribution is deliberately conservative: a click credits nobody, a signup
 * credits nobody, and only a completed first order pays a referrer. That is the
 * difference between a growth loop and a fraud vector.
 */
class SM_Bridge_Referrals {

	const CLICK_TTL_DAYS = 90;

	public static function boot(): void {
		// Nothing to hook: attribution arrives via register() and the orders slice.
	}

	/* ---------- codes ---------- */

	public static function code_for( int $user_id ): string {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'referrals' );

		$existing = $wpdb->get_var( $wpdb->prepare( "SELECT code FROM {$table} WHERE user_id = %d", $user_id ) );
		if ( $existing ) {
			return (string) $existing;
		}

		for ( $attempt = 0; $attempt < 5; $attempt++ ) {
			$code = self::generate_code( $user_id, $attempt );
			$taken = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$table} WHERE code = %s", $code ) );
			if ( $taken ) {
				continue;
			}
			$ok = $wpdb->insert(
				$table,
				[
					'user_id'    => $user_id,
					'code'       => $code,
					'referred_by' => null,
					'status'     => 'active',
					'created_at' => current_time( 'mysql', true ),
				],
				[ '%d', '%s', '%s', '%s', '%s' ]
			);
			if ( $ok ) {
				return $code;
			}
			// Lost a race with another request for the same user: read it back.
			$existing = $wpdb->get_var( $wpdb->prepare( "SELECT code FROM {$table} WHERE user_id = %d", $user_id ) );
			if ( $existing ) {
				return (string) $existing;
			}
		}

		return '';
	}

	/** Deterministic prefix (user id in base36) plus entropy for the rest. */
	public static function generate_code( int $user_id, int $attempt = 0 ): string {
		$body = strtoupper( base_convert( (string) max( 1, $user_id ), 10, 36 ) );
		$salt = strtoupper( substr( preg_replace( '/[^A-Z0-9]/', '', base64_encode( random_bytes( 6 ) ) ), 0, 3 ) );
		return 'SM' . $body . $salt;
	}

	/* ---------- attribution ---------- */

	/**
	 * Called by register(). Records who invited this user, and refuses
	 * self-referral and unknown codes without failing the registration.
	 */
	public static function attach_on_register( int $new_user_id, string $code ) {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'referrals' );
		$code  = strtoupper( preg_replace( '/[^A-Za-z0-9]/', '', $code ) );
		if ( '' === $code ) {
			return false;
		}

		$referrer = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$table} WHERE code = %s", $code ) );
		if ( ! $referrer ) {
			return new WP_Error( 'sm_ref_unknown', 'That referral code is not valid.', [ 'status' => 404 ] );
		}
		if ( (int) $referrer->user_id === $new_user_id ) {
			return new WP_Error( 'sm_ref_self', 'You cannot refer yourself.', [ 'status' => 422 ] );
		}

		// The new user gets their own code, and remembers who invited them.
		$own = self::code_for( $new_user_id );
		$wpdb->update(
			$table,
			[ 'referred_by' => (int) $referrer->user_id ],
			[ 'user_id' => $new_user_id ],
			[ '%d' ],
			[ '%d' ]
		);

		$wpdb->insert(
			SM_Bridge_DB::table( 'referral_events' ),
			[
				'referral_id'   => (int) $referrer->id,
				'visitor_hash'  => self::visitor_hash( $new_user_id ),
				'landing_path'  => '/register',
				'click_count'   => 1,
				'credit_status' => 'pending',
				'first_seen_at' => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%d', '%s', '%s' ]
		);

		return [ 'code' => $own, 'referred_by' => (int) $referrer->user_id ];
	}

	/** Stable per-account hash: never store a raw visitor id or IP. */
	public static function visitor_hash( int $user_id ): string {
		return hash( 'sha256', 'sm-ref:' . $user_id . ':' . sm_bridge_jwt_secret() );
	}

	/* ---------- reads ---------- */

	public static function summary( int $user_id ): array {
		global $wpdb;
		$table  = SM_Bridge_DB::table( 'referrals' );
		$events = SM_Bridge_DB::table( 'referral_events' );
		$ledger = SM_Bridge_DB::table( 'points_ledger' );

		$row  = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$table} WHERE user_id = %d", $user_id ) );
		$code = $row ? (string) $row->code : self::code_for( $user_id );

		$counts = [ 'total' => 0, 'pending' => 0, 'credited' => 0 ];
		if ( $row ) {
			$counts['total'] = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM {$events} WHERE referral_id = %d", $row->id ) );
			$counts['pending'] = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM {$events} WHERE referral_id = %d AND credit_status = 'pending'", $row->id ) );
			$counts['credited'] = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM {$events} WHERE referral_id = %d AND credit_status = 'credited'", $row->id ) );
		}

		$earned = (int) $wpdb->get_var( $wpdb->prepare(
			"SELECT COALESCE(SUM(points),0) FROM {$ledger} WHERE user_id = %d AND event_type IN ('referral','share')",
			$user_id
		) );

		return [
			'code'            => $code,
			'share_url'       => self::share_url( $code ),
			'joins'           => $counts['total'],
			'pending'         => $counts['pending'],
			'credited'        => $counts['credited'],
			'earned_points'   => $earned,
			'reward_points'   => (int) sm_bridge_setting( 'referral_points', 250 ),
			'credit_rule'     => 'credited after the invited customer completes their first order',
		];
	}

	public static function share_url( string $code ): string {
		$base = (string) sm_bridge_setting( 'share_base', 'https://sastamilaga.com/' );
		return rtrim( $base, '/' ) . '/?ref=' . rawurlencode( $code );
	}

	public static function summary_route() {
		$res = rest_ensure_response( self::summary( get_current_user_id() ) );
		$res->header( 'Cache-Control', 'private, max-age=60' );
		return $res;
	}

	/* ---------- share & earn ---------- */

	public static function share_claim( WP_REST_Request $req ) {
		global $wpdb;
		$user_id = get_current_user_id();

		$limited = SM_Bridge_Rate_Limit::hit( 'share_claim', 20, DAY_IN_SECONDS );
		if ( is_wp_error( $limited ) ) {
			return $limited;
		}

		$channel = sanitize_key( (string) ( $req->get_param( 'channel' ) ?: 'link' ) );
		$target  = esc_url_raw( (string) $req->get_param( 'target_url' ) );
		$token   = bin2hex( random_bytes( 16 ) );

		$ok = $wpdb->insert(
			SM_Bridge_DB::table( 'share_events' ),
			[
				'user_id'       => $user_id,
				'channel'       => substr( $channel, 0, 32 ),
				'token'         => $token,
				'target_url'    => $target ? substr( $target, 0, 255 ) : null,
				'credit_status' => 'pending',
				'created_at'    => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%s', '%s', '%s' ]
		);
		if ( ! $ok ) {
			return new WP_Error( 'sm_share_failed', 'Share could not be recorded.', [ 'status' => 500 ] );
		}

		$res = rest_ensure_response( [
			'token'      => $token,
			'channel'    => $channel,
			'share_url'  => add_query_arg( 'sm_share', $token, $target ?: home_url( '/' ) ),
			'credit_rule' => 'credited when an order arrives through this link',
			'reward_points' => (int) sm_bridge_setting( 'share_points', 50 ),
		] );
		$res->header( 'Cache-Control', 'no-store' );
		return $res;
	}

	/* ---------- conversion ---------- */

	/**
	 * Called once per completed order. Pays the referrer only on the invitee's
	 * first completed order, and pays a sharer only for the order that arrived
	 * through their token.
	 */
	public static function credit_for_order( int $order_id, int $user_id ): void {
		self::credit_referrer( $order_id, $user_id );
		self::credit_sharer( $order_id, $user_id );
	}

	private static function credit_referrer( int $order_id, int $user_id ): void {
		global $wpdb;
		$table  = SM_Bridge_DB::table( 'referrals' );
		$events = SM_Bridge_DB::table( 'referral_events' );

		$row = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$table} WHERE user_id = %d", $user_id ) );
		if ( ! $row || empty( $row->referred_by ) ) {
			return;
		}

		$event = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM {$events} WHERE referral_id = (SELECT id FROM {$table} WHERE user_id = %d) ORDER BY id DESC LIMIT 1",
			(int) $row->referred_by
		) );
		if ( $event && in_array( $event->credit_status, [ 'credited', 'blocked' ], true ) ) {
			return; // Already paid, or deliberately blocked by an admin.
		}

		$points = (int) sm_bridge_setting( 'referral_points', 250 );
		$result = SM_Bridge_Ledger::add( [
			'user_id'         => (int) $row->referred_by,
			'event_type'      => 'referral',
			'points'          => $points,
			'order_id'        => $order_id,
			'ref_id'          => (string) $user_id,
			'reason_code'     => 'first_order_completed',
			'note'            => 'Referral: invitee user ' . $user_id . ' completed order #' . $order_id,
			'idempotency_key' => 'ref:' . $order_id . ':referrer',
		] );
		if ( is_wp_error( $result ) ) {
			return;
		}

		if ( $event ) {
			$wpdb->update(
				$events,
				[ 'credit_status' => 'credited', 'converted_order_id' => $order_id, 'converted_at' => current_time( 'mysql', true ) ],
				[ 'id' => (int) $event->id ],
				[ '%s', '%d', '%s' ],
				[ '%d' ]
			);
		}
	}

	private static function credit_sharer( int $order_id, int $user_id ): void {
		global $wpdb;
		$events = SM_Bridge_DB::table( 'share_events' );

		$token = (string) get_post_meta( $order_id, '_sm_share_token', true );
		if ( '' === $token ) {
			return;
		}

		$row = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$events} WHERE token = %s", $token ) );
		if ( ! $row || (int) $row->user_id === $user_id || 'pending' !== $row->credit_status ) {
			return;
		}

		$result = SM_Bridge_Ledger::add( [
			'user_id'         => (int) $row->user_id,
			'event_type'      => 'share',
			'points'          => (int) sm_bridge_setting( 'share_points', 50 ),
			'order_id'        => $order_id,
			'ref_id'          => $token,
			'reason_code'     => 'share_converted',
			'note'            => 'Shared link produced order #' . $order_id,
			'idempotency_key' => 'share:' . $order_id . ':conversion',
		] );
		if ( is_wp_error( $result ) ) {
			return;
		}

		$wpdb->update(
			$events,
			[ 'credit_status' => 'credited', 'converted_order_id' => $order_id ],
			[ 'id' => (int) $row->id ],
			[ '%s', '%d' ],
			[ '%d' ]
		);
	}
}
