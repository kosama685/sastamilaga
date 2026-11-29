<?php
/**
 * Plugin Name:  Sasta Milaga Bridge
 * Description:  Headless REST bridge for the static storefront: auth, points ledger, referrals, spin, partners. Does not touch cart, checkout, payments, shipping or catalogue rendering.
 * Version:      0.1.0
 * Requires PHP: 8.1
 * Author:       Sasta Milaga
 * Text Domain:  sasta-bridge
 */

defined( 'ABSPATH' ) || exit;

define( 'SM_BRIDGE_VERSION', '0.1.0' );
define( 'SM_BRIDGE_FILE', __FILE__ );
define( 'SM_BRIDGE_DIR', plugin_dir_path( __FILE__ ) );
define( 'SM_BRIDGE_NS', 'sm/v1' );

require_once SM_BRIDGE_DIR . 'includes/class-db.php';
require_once SM_BRIDGE_DIR . 'includes/class-cors.php';
require_once SM_BRIDGE_DIR . 'includes/class-rate-limit.php';
require_once SM_BRIDGE_DIR . 'includes/class-auth.php';
require_once SM_BRIDGE_DIR . 'includes/class-api.php';

// Slice 2+ live in their own files and are loaded when present, so activating
// this plugin never fatals on a half-deployed update.
foreach ( [ 'ledger', 'referrals', 'spin', 'partners', 'orders' ] as $sm_slice ) {
	$sm_file = SM_BRIDGE_DIR . 'includes/class-' . $sm_slice . '.php';
	if ( file_exists( $sm_file ) ) {
		require_once $sm_file;
	}
}

register_activation_hook( __FILE__, [ 'SM_Bridge_DB', 'install' ] );

add_action( 'plugins_loaded', static function () {
	SM_Bridge_DB::maybe_upgrade();
	SM_Bridge_API::boot();
} );

/**
 * Shared helpers.
 */
function sm_bridge_setting( string $key, $default = null ) {
	$opts = (array) get_option( 'sm_bridge_settings', [] );
	return array_key_exists( $key, $opts ) ? $opts[ $key ] : $default;
}

function sm_bridge_jwt_secret(): string {
	// Prefer a dedicated secret; fall back to the WordPress auth salt so a fresh
	// install is not silently unsigned.
	$secret = defined( 'SM_JWT_SECRET' ) ? SM_JWT_SECRET : sm_bridge_setting( 'jwt_secret' );
	if ( ! $secret ) {
		$secret = wp_salt( 'auth' );
	}
	return (string) $secret;
}

function sm_bridge_is_https(): bool {
	return ( function_exists( 'is_ssl' ) && is_ssl() )
		|| ( isset( $_SERVER['HTTP_X_FORWARDED_PROTO'] ) && 'https' === $_SERVER['HTTP_X_FORWARDED_PROTO'] );
}
