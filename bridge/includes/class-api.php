<?php
defined( 'ABSPATH' ) || exit;

/**
 * Route table. Slices register their own callbacks; a slice whose class file is
 * missing answers 501 instead of 404, which keeps the JS client honest about
 * what is actually available on this stage.
 */
class SM_Bridge_API {

	public static function boot(): void {
		add_action( 'rest_api_init', [ __CLASS__, 'routes' ] );
		add_filter( 'rest_authentication_errors', [ __CLASS__, 'allow_bearer' ] );
		SM_Bridge_CORS::boot();

		// Optional slices hook WooCommerce status changes and roles. Each is
		// guarded so a partially deployed plugin cannot fatal.
		if ( class_exists( 'SM_Bridge_Partners' ) ) {
			SM_Bridge_Partners::boot();
		}
		if ( class_exists( 'SM_Bridge_Orders' ) ) {
			SM_Bridge_Orders::boot();
		}
		if ( class_exists( 'SM_Bridge_Referrals' ) ) {
			SM_Bridge_Referrals::boot();
		}
	}

	/**
	 * The storefront is cross-origin while the API lives on WordPress: accept the
	 * bearer token on /sm/v1 routes without requiring a dashboard cookie.
	 */
	public static function allow_bearer( $result ) {
		if ( ! empty( $result ) ) {
			return $result;
		}
		if ( 0 !== strpos( (string) ( $GLOBALS['wp']->query_vars['rest_route'] ?? '' ), '/' . SM_BRIDGE_NS ) ) {
			return $result;
		}
		if ( SM_Bridge_Auth::current_user_id() ) {
			return true;
		}
		return $result;
	}

	private static function stub( string $name ) {
		return static function () use ( $name ) {
			return new WP_Error(
				'sm_not_implemented',
				$name . ' is not available yet on this stage.',
				[ 'status' => 501 ]
			);
		};
	}

	public static function routes(): void {
		$auth = [ 'SM_Bridge_Auth', 'require_login' ];

		register_rest_route( SM_BRIDGE_NS, '/health', [
			'methods'             => 'GET',
			'callback'            => static function () {
				return rest_ensure_response( [
					'ok'      => true,
					'version' => SM_BRIDGE_VERSION,
					'slices'  => [
						'auth'      => true,
						'ledger'    => class_exists( 'SM_Bridge_Ledger' ),
						'referrals' => class_exists( 'SM_Bridge_Referrals' ),
						'spin'      => class_exists( 'SM_Bridge_Spin' ),
						'partners'  => class_exists( 'SM_Bridge_Partners' ),
						'orders'    => class_exists( 'SM_Bridge_Orders' ),
					],
				] );
			},
			'permission_callback' => '__return_true',
		] );

		/* ---- slice 1: auth ---- */
		register_rest_route( SM_BRIDGE_NS, '/auth/register', [
			'methods'             => 'POST',
			'callback'            => [ 'SM_Bridge_Auth', 'register' ],
			'permission_callback' => '__return_true',
		] );
		register_rest_route( SM_BRIDGE_NS, '/auth/login', [
			'methods'             => 'POST',
			'callback'            => [ 'SM_Bridge_Auth', 'login' ],
			'permission_callback' => '__return_true',
		] );
		register_rest_route( SM_BRIDGE_NS, '/auth/refresh', [
			'methods'             => 'POST',
			'callback'            => [ 'SM_Bridge_Auth', 'refresh' ],
			'permission_callback' => '__return_true',
		] );
		register_rest_route( SM_BRIDGE_NS, '/auth/logout', [
			'methods'             => 'POST',
			'callback'            => [ 'SM_Bridge_Auth', 'logout' ],
			'permission_callback' => '__return_true',
		] );
		register_rest_route( SM_BRIDGE_NS, '/auth/me', [
			'methods'             => 'GET',
			'callback'            => [ 'SM_Bridge_Auth', 'me' ],
			'permission_callback' => $auth,
		] );

		/* ---- slice 2: rewards, referrals, spin, partners ---- */
		$planned = [
			'/rewards/summary'   => [ 'GET', 'SM_Bridge_Ledger', 'summary_route' ],
			'/rewards/history'   => [ 'GET', 'SM_Bridge_Ledger', 'history_route' ],
			'/spin/config'       => [ 'GET', 'SM_Bridge_Spin', 'config' ],
			'/spin/claim'        => [ 'POST', 'SM_Bridge_Spin', 'claim' ],
			'/referrals/summary' => [ 'GET', 'SM_Bridge_Referrals', 'summary_route' ],
			'/share/claim'       => [ 'POST', 'SM_Bridge_Referrals', 'share_claim' ],
			'/partner/apply'     => [ 'POST', 'SM_Bridge_Partners', 'apply' ],
			'/partner/status'    => [ 'GET', 'SM_Bridge_Partners', 'status' ],
		];

		foreach ( $planned as $path => $spec ) {
			list( $method, $class, $fn ) = $spec;
			$callback = class_exists( $class ) && method_exists( $class, $fn )
				? [ $class, $fn ]
				: self::stub( $path );
			register_rest_route( SM_BRIDGE_NS, $path, [
				'methods'             => $method,
				'callback'            => $callback,
				'permission_callback' => $auth,
			] );
		}
	}
}
