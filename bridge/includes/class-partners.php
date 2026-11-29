<?php
defined( 'ABSPATH' ) || exit;

/**
 * Partner (reseller / dropshipper) applications.
 *
 * An application is data, not a privilege. Nothing here grants a capability:
 * approval is a human action that adds the sm_partner role, and product listings
 * remain unpublished until moderated.
 */
class SM_Bridge_Partners {

	const ROLE = 'sm_partner';
	const STATE_NONE     = 'none';
	const STATE_PENDING  = 'pending';
	const STATE_APPROVED = 'approved';
	const STATE_REJECTED = 'rejected';

	public static function boot(): void {
		add_action( 'admin_init', [ __CLASS__, 'maybe_add_role' ] );
	}

	public static function maybe_add_role(): void {
		if ( get_role( self::ROLE ) ) {
			return;
		}
		add_role( self::ROLE, 'Partner (reseller)', [
			'read'         => true,
			'upload_files' => true,
		] );
	}

	/* ---------- reads ---------- */

	public static function latest_for( int $user_id ): ?object {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'partner_applications' );
		$row   = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM {$table} WHERE user_id = %d ORDER BY id DESC LIMIT 1",
			$user_id
		) );
		return $row ?: null;
	}

	public static function state_for( int $user_id ): string {
		if ( $user_id && in_array( self::ROLE, (array) ( get_userdata( $user_id )->roles ?? [] ), true ) ) {
			return self::STATE_APPROVED;
		}
		$row = self::latest_for( $user_id );
		return $row ? (string) $row->status : self::STATE_NONE;
	}

	public static function status() {
		$user_id = get_current_user_id();
		$row     = self::latest_for( $user_id );

		$res = rest_ensure_response( [
			'state'        => self::state_for( $user_id ),
			'application'  => $row ? [
				'id'            => (int) $row->id,
				'business_name' => $row->business_name,
				'city'          => $row->city,
				'status'        => $row->status,
				'created_at'    => $row->created_at,
				'reviewed_at'   => $row->reviewed_at,
			] : null,
			'can_apply'    => ! $row || in_array( $row->status, [ self::STATE_REJECTED ], true ),
			'what_happens' => 'Our team reviews applications within 2 working days, then enables reseller pricing and the import tool.',
		] );
		$res->header( 'Cache-Control', 'private, max-age=60' );
		return $res;
	}

	/* ---------- writes ---------- */

	public static function apply( WP_REST_Request $req ) {
		global $wpdb;
		$user_id = get_current_user_id();

		$limited = SM_Bridge_Rate_Limit::hit( 'partner_apply', 5, DAY_IN_SECONDS );
		if ( is_wp_error( $limited ) ) {
			return $limited;
		}

		$existing = self::latest_for( $user_id );
		if ( $existing && in_array( $existing->status, [ self::STATE_PENDING, self::STATE_APPROVED ], true ) ) {
			return new WP_Error(
				'sm_partner_exists',
				self::STATE_APPROVED === $existing->status
					? 'You are already an approved partner.'
					: 'Your application is already under review.',
				[ 'status' => 409 ]
			);
		}

		$business = sanitize_text_field( (string) $req->get_param( 'business_name' ) );
		$city     = sanitize_text_field( (string) $req->get_param( 'city' ) );
		$store    = esc_url_raw( (string) $req->get_param( 'store_url' ) );
		$sell     = sanitize_textarea_field( (string) $req->get_param( 'what_sell' ) );
		$exp      = sanitize_textarea_field( (string) $req->get_param( 'experience' ) );
		$payout   = sanitize_email( (string) $req->get_param( 'payout_email' ) );

		if ( strlen( $business ) < 2 ) {
			return new WP_Error( 'sm_partner_bad', 'A business or store name is required.', [ 'status' => 422 ] );
		}

		$wpdb->insert(
			SM_Bridge_DB::table( 'partner_applications' ),
			[
				'user_id'       => $user_id,
				'business_name' => substr( $business, 0, 190 ),
				'city'          => substr( $city, 0, 90 ),
				'store_url'     => $store ? substr( $store, 0, 255 ) : null,
				'what_sell'     => $what_sell = ( '' === $sell ? null : substr( $sell, 0, 2000 ) ),
				'experience'    => '' === $exp ? null : substr( $exp, 0, 2000 ),
				'payout_email'  => $payout ?: null,
				'status'        => self::STATE_PENDING,
				'created_at'    => current_time( 'mysql', true ),
			],
			[ '%d', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s' ]
		);

		if ( ! $wpdb->insert_id ) {
			return new WP_Error( 'sm_partner_write', 'Application could not be saved.', [ 'status' => 500 ] );
		}

		$admin_email = (string) sm_bridge_setting( 'partner_notify_email', get_option( 'admin_email' ) );
		if ( $admin_email ) {
			wp_mail(
				$admin_email,
				'New partner application: ' . $business,
				"User #{$user_id}\nBusiness: {$business}\nCity: {$city}\nStore: {$store}\n\nReview: " . admin_url( 'admin.php?page=sm-bridge-partners' )
			);
		}

		$res = rest_ensure_response( [
			'ok'      => true,
			'state'   => self::STATE_PENDING,
			'message' => 'Application received. We review within 2 working days.',
		] );
		$res->header( 'Cache-Control', 'no-store' );
		return $res;
	}

	/**
	 * Human approval. Called from WP-CLI or an admin screen, never from a route
	 * a customer can reach.
	 */
	public static function approve( int $application_id, int $reviewer_id, string $decision = 'approved' ) {
		global $wpdb;
		$table = SM_Bridge_DB::table( 'partner_applications' );
		$row   = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$table} WHERE id = %d", $application_id ) );
		if ( ! $row ) {
			return new WP_Error( 'sm_partner_missing', 'Application not found.', [ 'status' => 404 ] );
		}
		if ( ! in_array( $decision, [ self::STATE_APPROVED, self::STATE_REJECTED ], true ) ) {
			return new WP_Error( 'sm_partner_decision', 'Decision must be approved or rejected.', [ 'status' => 422 ] );
		}

		$wpdb->update(
			$table,
			[ 'status' => $decision, 'reviewer_id' => $reviewer_id, 'reviewed_at' => current_time( 'mysql', true ) ],
			[ 'id' => $application_id ],
			[ '%s', '%d', '%s' ],
			[ '%d' ]
		);

		if ( self::STATE_APPROVED === $decision ) {
			self::maybe_add_role();
			$user = new WP_User( (int) $row->user_id );
			$user->add_role( self::ROLE );
		}

		return [ 'id' => $application_id, 'user_id' => (int) $row->user_id, 'decision' => $decision ];
	}
}
