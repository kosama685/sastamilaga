<?php
defined( 'ABSPATH' ) || exit;

/**
 * Stateless bearer auth: short-lived access token, rotating refresh token in an
 * HttpOnly cookie. Passwords never leave wp_signon().
 *
 * Optional integrations (referrals, partners, ledger, orders) are guarded with
 * class_exists() so this file is safe to activate before those slices land.
 */
class SM_Bridge_Auth {

	const ACCESS_TTL  = 900;     // 15 minutes.
	const REFRESH_TTL = 1209600; // 14 days.
	const COOKIE      = 'sm_rt';

	/* ---------- token plumbing ---------- */

	private static function b64( string $raw ): string {
		return rtrim( strtr( base64_encode( $raw ), '+/', '-_' ), '=' );
	}

	private static function b64d( string $raw ): string {
		return base64_decode( strtr( $raw, '-_', '+/' ) . str_repeat( '=', ( 4 - strlen( $raw ) % 4 ) % 4 ) );
	}

	public static function issue_access( int $user_id ): string {
		$header  = self::b64( wp_json_encode( [ 'alg' => 'HS256', 'typ' => 'JWT' ] ) );
		$payload = self::b64( wp_json_encode( [
			'sub' => $user_id,
			'iat' => time(),
			'exp' => time() + self::ACCESS_TTL,
			'iss' => home_url(),
		] ) );
		$sig = self::b64( hash_hmac( 'sha256', $header . '.' . $payload, sm_bridge_jwt_secret(), true ) );
		return $header . '.' . $payload . '.' . $sig;
	}

	/** @return int user id, 0 when the token is absent, forged or expired. */
	public static function verify_access( string $token ): int {
		$parts = explode( '.', $token );
		if ( 3 !== count( $parts ) ) {
			return 0;
		}
		list( $header, $payload, $sig ) = $parts;
		$expected = self::b64( hash_hmac( 'sha256', $header . '.' . $payload, sm_bridge_jwt_secret(), true ) );
		if ( ! hash_equals( $expected, $sig ) ) {
			return 0;
		}
		$claims = json_decode( self::b64d( $payload ), true );
		if ( ! is_array( $claims ) || empty( $claims['sub'] ) || (int) ( $claims['exp'] ?? 0 ) < time() ) {
			return 0;
		}
		return (int) $claims['sub'];
	}

	public static function current_user_id(): int {
		$header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
		if ( ! $header && function_exists( 'getallheaders' ) ) {
			$all    = getallheaders();
			$header = $all['Authorization'] ?? '';
		}
		if ( ! $header || ! preg_match( '/^Bearer\s+(.+)$/i', $header, $m ) ) {
			return 0;
		}
		return self::verify_access( trim( $m[1] ) );
	}

	/** permission_callback used by every authenticated route. */
	public static function require_login() {
		$uid = self::current_user_id();
		if ( ! $uid ) {
			return new WP_Error( 'sm_unauthorized', 'Authentication required.', [ 'status' => 401 ] );
		}
		wp_set_current_user( $uid );
		return true;
	}

	private static function set_refresh_cookie( string $token ): void {
		setcookie( self::COOKIE, $token, [
			'expires'  => time() + self::REFRESH_TTL,
			'path'     => '/',
			'secure'   => sm_bridge_is_https(),
			'httponly' => true,
			'samesite' => 'Lax',
		] );
	}

	private static function issue_refresh( int $user_id ): string {
		$token = wp_generate_password( 48, false, false );
		set_transient( 'sm_rt_' . hash( 'sha256', $token ), $user_id, self::REFRESH_TTL );
		return $token;
	}

	/* ---------- endpoints ---------- */

	public static function register( WP_REST_Request $req ) {
		$limited = SM_Bridge_Rate_Limit::hit( 'register', 8, HOUR_IN_SECONDS );
		if ( is_wp_error( $limited ) ) {
			return $limited;
		}

		$email    = sanitize_email( (string) $req->get_param( 'email' ) );
		$password = (string) $req->get_param( 'password' );
		$name     = sanitize_text_field( (string) $req->get_param( 'name' ) );
		$phone    = sanitize_text_field( (string) $req->get_param( 'phone' ) );
		$ref      = sanitize_text_field( (string) $req->get_param( 'ref' ) );

		if ( ! is_email( $email ) || strlen( $password ) < 8 ) {
			return new WP_Error( 'sm_bad_input', 'A valid email and a password of at least 8 characters are required.', [ 'status' => 422 ] );
		}
		if ( email_exists( $email ) ) {
			return new WP_Error( 'sm_exists', 'An account with this email already exists.', [ 'status' => 409 ] );
		}

		$user_id = wp_insert_user( [
			'user_login'   => $email,
			'user_email'   => $email,
			'user_pass'    => $password,
			'display_name' => $name ? $name : $email,
			'role'         => 'customer',
		] );
		if ( is_wp_error( $user_id ) ) {
			return $user_id;
		}
		if ( $phone ) {
			update_user_meta( $user_id, 'billing_phone', $phone );
		}
		if ( $ref && class_exists( 'SM_Bridge_Referrals' ) ) {
			SM_Bridge_Referrals::attach_on_register( (int) $user_id, $ref );
		}

		self::set_refresh_cookie( self::issue_refresh( (int) $user_id ) );

		return rest_ensure_response( [
			'access_token' => self::issue_access( (int) $user_id ),
			'expires_in'   => self::ACCESS_TTL,
			'user'         => self::public_user( (int) $user_id ),
		] );
	}

	public static function login( WP_REST_Request $req ) {
		$limited = SM_Bridge_Rate_Limit::hit( 'login', 10, 15 * MINUTE_IN_SECONDS );
		if ( is_wp_error( $limited ) ) {
			return $limited;
		}

		$login    = sanitize_text_field( (string) ( $req->get_param( 'email' ) ? $req->get_param( 'email' ) : $req->get_param( 'login' ) ) );
		$password = (string) $req->get_param( 'password' );

		$user = wp_signon( [
			'user_login'    => $login,
			'user_password' => $password,
			'remember'      => true,
		], is_ssl() );

		if ( is_wp_error( $user ) ) {
			return new WP_Error( 'sm_login_failed', 'Email or password is incorrect.', [ 'status' => 401 ] );
		}

		SM_Bridge_Rate_Limit::clear( 'login' );
		self::set_refresh_cookie( self::issue_refresh( (int) $user->ID ) );

		return rest_ensure_response( [
			'access_token' => self::issue_access( (int) $user->ID ),
			'expires_in'   => self::ACCESS_TTL,
			'user'         => self::public_user( (int) $user->ID ),
		] );
	}

	public static function refresh() {
		$raw = $_COOKIE[ self::COOKIE ] ?? '';
		if ( ! $raw ) {
			return new WP_Error( 'sm_no_refresh', 'Session expired.', [ 'status' => 401 ] );
		}
		$key     = 'sm_rt_' . hash( 'sha256', $raw );
		$user_id = (int) get_transient( $key );
		if ( ! $user_id ) {
			return new WP_Error( 'sm_no_refresh', 'Session expired.', [ 'status' => 401 ] );
		}
		delete_transient( $key ); // Rotation: the previous refresh token is single-use.
		self::set_refresh_cookie( self::issue_refresh( $user_id ) );

		return rest_ensure_response( [
			'access_token' => self::issue_access( $user_id ),
			'expires_in'   => self::ACCESS_TTL,
		] );
	}

	public static function logout() {
		$raw = $_COOKIE[ self::COOKIE ] ?? '';
		if ( $raw ) {
			delete_transient( 'sm_rt_' . hash( 'sha256', $raw ) );
		}
		setcookie( self::COOKIE, '', [ 'expires' => time() - 3600, 'path' => '/' ] );
		wp_logout();
		return rest_ensure_response( [ 'ok' => true ] );
	}

	public static function me() {
		$uid = get_current_user_id();
		return rest_ensure_response( [
			'user'    => self::public_user( $uid ),
			'rewards' => class_exists( 'SM_Bridge_Ledger' ) ? SM_Bridge_Ledger::summary( $uid ) : null,
			'orders'  => class_exists( 'SM_Bridge_Orders' ) ? SM_Bridge_Orders::recent_for_user( $uid, 10 ) : [],
		] );
	}

	public static function public_user( int $user_id ): array {
		$u = get_userdata( $user_id );
		if ( ! $u ) {
			return [];
		}
		return [
			'id'            => $user_id,
			'name'          => $u->display_name,
			'email'         => $u->user_email,
			'roles'         => array_values( (array) $u->roles ),
			'registered'    => $u->user_registered,
			'partner_state' => class_exists( 'SM_Bridge_Partners' ) ? SM_Bridge_Partners::state_for( $user_id ) : 'none',
		];
	}
}
