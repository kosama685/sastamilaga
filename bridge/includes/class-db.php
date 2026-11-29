<?php
defined( 'ABSPATH' ) || exit;

/**
 * Schema for the bridge's own tables.
 *
 * Nothing here duplicates WooCommerce data: orders stay in WooCommerce, and the
 * ledger stores only the points movement that resulted from an order event.
 */
class SM_Bridge_DB {

	const SCHEMA = '2026_11_29_1';

	public static function maybe_upgrade(): void {
		if ( get_option( 'sm_bridge_schema' ) !== self::SCHEMA ) {
			self::install();
			update_option( 'sm_bridge_schema', self::SCHEMA, false );
		}
	}

	public static function install(): void {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		$charset = $wpdb->get_charset_collate();
		$p       = $wpdb->prefix;

		$sql = [];

		$sql[] = "CREATE TABLE {$p}sm_points_ledger (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			user_id BIGINT UNSIGNED NOT NULL,
			event_type VARCHAR(32) NOT NULL,
			points INT NOT NULL,
			balance_after INT NOT NULL,
			order_id BIGINT UNSIGNED NULL,
			ref_id VARCHAR(64) NULL,
			reason_code VARCHAR(64) NULL,
			note VARCHAR(190) NULL,
			idempotency_key VARCHAR(64) NULL,
			expires_at DATETIME NULL,
			created_at DATETIME NOT NULL,
			PRIMARY KEY (id),
			KEY user_created (user_id, created_at),
			UNIQUE KEY idem (idempotency_key)
		) $charset;";

		$sql[] = "CREATE TABLE {$p}sm_referrals (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			user_id BIGINT UNSIGNED NOT NULL,
			code VARCHAR(32) NOT NULL,
			referred_by BIGINT UNSIGNED NULL,
			status VARCHAR(24) NOT NULL DEFAULT 'active',
			created_at DATETIME NOT NULL,
			PRIMARY KEY (id),
			UNIQUE KEY code (code),
			UNIQUE KEY user (user_id)
		) $charset;";

		$sql[] = "CREATE TABLE {$p}sm_referral_events (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			referral_id BIGINT UNSIGNED NOT NULL,
			visitor_hash CHAR(64) NOT NULL,
			landing_path VARCHAR(255) NULL,
			click_count INT UNSIGNED NOT NULL DEFAULT 1,
			converted_order_id BIGINT UNSIGNED NULL,
			credit_status VARCHAR(24) NOT NULL DEFAULT 'pending',
			first_seen_at DATETIME NOT NULL,
			converted_at DATETIME NULL,
			PRIMARY KEY (id),
			KEY referral (referral_id),
			KEY visitor (visitor_hash)
		) $charset;";

		$sql[] = "CREATE TABLE {$p}sm_spins (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			user_id BIGINT UNSIGNED NOT NULL,
			channel VARCHAR(24) NOT NULL DEFAULT 'daily',
			result_id VARCHAR(48) NOT NULL,
			points INT NOT NULL DEFAULT 0,
			cost_points INT NOT NULL DEFAULT 0,
			spin_date DATE NOT NULL,
			ip_hash CHAR(64) NULL,
			created_at DATETIME NOT NULL,
			PRIMARY KEY (id),
			UNIQUE KEY once_per_day (user_id, channel, spin_date)
		) $charset;";

		$sql[] = "CREATE TABLE {$p}sm_partner_applications (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			user_id BIGINT UNSIGNED NOT NULL,
			business_name VARCHAR(190) NOT NULL,
			city VARCHAR(90) NULL,
			store_url VARCHAR(255) NULL,
			what_sell TEXT NULL,
			experience TEXT NULL,
			payout_email VARCHAR(190) NULL,
			status VARCHAR(24) NOT NULL DEFAULT 'pending',
			reviewer_id BIGINT UNSIGNED NULL,
			reviewed_at DATETIME NULL,
			created_at DATETIME NOT NULL,
			PRIMARY KEY (id),
			KEY user (user_id),
			KEY status (status)
		) $charset;";

		$sql[] = "CREATE TABLE {$p}sm_share_events (
			id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
			user_id BIGINT UNSIGNED NOT NULL,
			channel VARCHAR(32) NOT NULL,
			token CHAR(64) NOT NULL,
			target_url VARCHAR(255) NULL,
			visitor_hash CHAR(64) NULL,
			converted_order_id BIGINT UNSIGNED NULL,
			credit_status VARCHAR(24) NOT NULL DEFAULT 'pending',
			created_at DATETIME NOT NULL,
			PRIMARY KEY (id),
			UNIQUE KEY token (token),
			KEY user (user_id)
		) $charset;";

		foreach ( $sql as $statement ) {
			dbDelta( $statement );
		}
	}

	public static function table( string $name ): string {
		global $wpdb;
		return $wpdb->prefix . 'sm_' . $name;
	}
}
