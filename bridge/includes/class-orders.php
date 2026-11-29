<?php
defined( 'ABSPATH' ) || exit;

/**
 * WooCommerce order bridge.
 *
 * WooCommerce stays the source of truth for orders. This class only reacts to
 * status changes and translates them into ledger entries, so the storefront's
 * cart, checkout, payment and shipping code is never touched.
 */
class SM_Bridge_Orders {

	public static function boot(): void {
		add_action( 'woocommerce_order_status_completed', [ __CLASS__, 'on_completed' ], 20, 1 );
		add_action( 'woocommerce_order_status_refunded', [ __CLASS__, 'on_reversed' ], 20, 1 );
		add_action( 'woocommerce_order_status_cancelled', [ __CLASS__, 'on_reversed' ], 20, 1 );
		add_action( 'woocommerce_checkout_order_processed', [ __CLASS__, 'capture_share_token' ], 20, 3 );
	}

	private static function wc_ready(): bool {
		return function_exists( 'wc_get_order' );
	}

	/** Reads for /auth/me and the account screen. */
	public static function recent_for_user( int $user_id, int $limit = 10 ): array {
		if ( ! self::wc_ready() ) {
			return [];
		}

		$orders = wc_get_orders( [
			'customer_id' => $user_id,
			'limit'       => $limit,
			'orderby'     => 'date',
			'order'       => 'DESC',
			'status'      => array_keys( wc_get_order_statuses() ),
		] );

		return array_map( static function ( $order ) {
			return [
				'id'       => (int) $order->get_id(),
				'number'   => $order->get_order_number(),
				'status'   => $order->get_status(),
				'total'    => (float) $order->get_total(),
				'currency' => $order->get_currency(),
				'date'     => $order->get_date_created() ? $order->get_date_created()->date( 'c' ) : null,
				'items'    => (int) $order->get_item_count(),
			];
		}, $orders ?: [] );
	}

	/**
	 * Remember which share link produced this checkout, so conversion credit can
	 * be attributed later. The token is opaque and meaningless without the row.
	 */
	public static function capture_share_token( $order_id, $posted_data = [], $order = null ): void {
		$token = isset( $_COOKIE['sm_share'] ) ? preg_replace( '/[^a-f0-9]/', '', (string) $_COOKIE['sm_share'] ) : '';
		if ( $token && strlen( $token ) >= 16 ) {
			update_post_meta( (int) $order_id, '_sm_share_token', substr( $token, 0, 64 ) );
		}
	}

	/** Completion: points, level spend, and referral/share credit. */
	public static function on_completed( $order_id ): void {
		if ( ! self::wc_ready() ) {
			return;
		}
		$order = wc_get_order( $order_id );
		if ( ! $order ) {
			return;
		}

		$user_id = (int) $order->get_customer_id();
		if ( ! $user_id ) {
			return;
		}

		// Goods only: shipping and fees are not the customer's purchase.
		$goods = (float) $order->get_subtotal();
		SM_Bridge_Ledger::credit_order( (int) $order_id, $user_id, $goods );

		$spend = (int) get_user_meta( $user_id, 'sm_lifetime_spent', true );
		update_user_meta( $user_id, 'sm_lifetime_spent', $spend + (int) round( $goods ) );

		if ( class_exists( 'SM_Bridge_Referrals' ) ) {
			SM_Bridge_Referrals::credit_for_order( (int) $order_id, $user_id );
		}
	}

	/** Refund or cancellation after completion: remove what was earned. */
	public static function on_reversed( $order_id ): void {
		if ( ! self::wc_ready() ) {
			return;
		}
		$order = wc_get_order( $order_id );
		if ( ! $order ) {
			return;
		}
		$user_id = (int) $order->get_customer_id();
		if ( ! $user_id ) {
			return;
		}

		SM_Bridge_Ledger::reverse_order( (int) $order_id, $user_id, 'order_' . $order->get_status() );
	}
}
