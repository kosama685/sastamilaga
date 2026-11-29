<?php
defined( 'ABSPATH' ) || exit;

/**
 * Transient-based limiter. Deliberately simple and dependency-free; swap for
 * Redis/object cache on a busy site by replacing the two methods below.
 */
class SM_Bridge_Rate_Limit {

	public static function key( string $bucket ): string {
		$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '0.0.0.0';
		return 'sm_rl_' . $bucket . '_' . md5( $ip . '|' . ( $_SERVER['HTTP_USER_AGENT'] ?? '' ) );
	}

	/**
	 * @return true|WP_Error
	 */
	public static function hit( string $bucket, int $limit, int $window ) {
		$key   = self::key( $bucket );
		$count = (int) get_transient( $key );
		if ( $count >= $limit ) {
			return new WP_Error( 'sm_rate_limited', 'Too many attempts. Try again later.', [ 'status' => 429 ] );
		}
		set_transient( $key, $count + 1, $window );
		return true;
	}

	public static function clear( string $bucket ): void {
		delete_transient( self::key( $bucket ) );
	}
}
