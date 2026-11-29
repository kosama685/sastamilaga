<?php
defined( 'ABSPATH' ) || exit;

/**
 * Same-origin is the default: when the storefront is served from the WordPress
 * host through /api/* no CORS header is needed at all. This class only adds
 * headers for an explicitly allow-listed origin.
 */
class SM_Bridge_CORS {

	public static function boot(): void {
		add_action( 'rest_api_init', [ __CLASS__, 'headers' ], 15 );
	}

	public static function allowed_origin(): string {
		$origin  = get_http_origin();
		$allowed = array_filter( (array) sm_bridge_setting( 'allowed_origins', [] ) );
		if ( $origin && in_array( $origin, $allowed, true ) ) {
			return $origin;
		}
		return '';
	}

	public static function headers(): void {
		$origin = self::allowed_origin();
		if ( ! $origin ) {
			return;
		}
		header( 'Access-Control-Allow-Origin: ' . $origin );
		header( 'Vary: Origin', false );
		header( 'Access-Control-Allow-Credentials: true' );
		header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS' );
		header( 'Access-Control-Allow-Headers: Authorization, Content-Type, X-SM-Client' );
		header( 'Access-Control-Max-Age: 600' );
	}
}
