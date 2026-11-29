<?php
/**
 * WordPress-free smoke test for the bridge's decision logic.
 *
 *   php bridge/tests/smoke.php
 *
 * Only pure functions are exercised: no database, no WordPress, no WooCommerce.
 * Anything that needs wpdb is covered by the staging checklist in README.md.
 */

define( 'ABSPATH', __DIR__ . '/' );

$fails = 0;
$runs  = 0;

function check( string $name, bool $ok, string $detail = '' ): void {
	global $fails, $runs;
	$runs++;
	if ( ! $ok ) {
		$fails++;
		echo "FAIL  {$name}" . ( $detail ? "  ({$detail})" : '' ) . "\n";
	} else {
		echo "ok    {$name}\n";
	}
}

function sm_bridge_setting( string $key, $default = null ) { return $default; }
function current_time( string $type ) { return 'Y-m-d' === $type ? gmdate( 'Y-m-d' ) : gmdate( 'Y-m-d H:i:s' ); }

require __DIR__ . '/../includes/class-ledger.php';
require __DIR__ . '/../includes/class-spin.php';
require __DIR__ . '/../includes/class-referrals.php';

/* ---------- levels ---------- */
check( 'level: new customer is bronze', SM_Bridge_Ledger::level_for_spend( 0 )['key'] === 'bronze' );
check( 'level: 49,999 stays bronze', SM_Bridge_Ledger::level_for_spend( 49999 )['key'] === 'bronze' );
check( 'level: 50,000 is silver', SM_Bridge_Ledger::level_for_spend( 50000 )['key'] === 'silver' );
check( 'level: 150,000 is gold', SM_Bridge_Ledger::level_for_spend( 150000 )['key'] === 'gold' );
check( 'level: 400,000 is platinum', SM_Bridge_Ledger::level_for_spend( 400000 )['key'] === 'platinum' );
check( 'level: next after gold is platinum', SM_Bridge_Ledger::next_level( 150000 )['key'] === 'platinum' );
check( 'level: platinum has no next', null === SM_Bridge_Ledger::next_level( 400000 ) );

/* ---------- points maths ---------- */
check( 'points: Rs 0 earns nothing', 0 === SM_Bridge_Ledger::points_for_amount( 0 ) );
check( 'points: Rs 99 earns nothing', 0 === SM_Bridge_Ledger::points_for_amount( 99 ) );
check( 'points: Rs 1,000 = 10 points', 10 === SM_Bridge_Ledger::points_for_amount( 1000 ) );
check( 'points: Rs 1,250 = 12 points (floor)', 12 === SM_Bridge_Ledger::points_for_amount( 1250 ) );
check( 'points: silver multiplies by 1.25', 13 === SM_Bridge_Ledger::points_for_amount( 1000, 50000 ), '10 base * 1.25 = 12.5 -> 13' );
check( 'points: platinum doubles', 20 === SM_Bridge_Ledger::points_for_amount( 1000, 400000 ) );
check( 'points: negative amount is ignored', 0 === SM_Bridge_Ledger::points_for_amount( -500 ) );

/* ---------- redemption guard ---------- */
check( 'redeem: 30% cap on Rs 1,000 is 300', 300 === SM_Bridge_Ledger::max_redeemable( 1000, 5000 ) );
check( 'redeem: balance caps it', 120 === SM_Bridge_Ledger::max_redeemable( 1000, 120 ) );
check( 'redeem: below minimum returns 0', 0 === SM_Bridge_Ledger::max_redeemable( 100, 30 ) );
check( 'redeem: shipping is never redeemable', 0 === SM_Bridge_Ledger::max_redeemable( 0, 5000 ) );

/* ---------- weighted spin ---------- */
$weights = [ 260, 300, 210, 120, 70, 30, 8, 2 ];
$total   = array_sum( $weights );
check( 'spin: first bucket at roll 0', 0 === SM_Bridge_Spin::pick_index( $weights, 0 ) );
check( 'spin: boundary lands in second bucket', 1 === SM_Bridge_Spin::pick_index( $weights, 260 ) );
check( 'spin: last bucket is reachable', 7 === SM_Bridge_Spin::pick_index( $weights, $total - 1 ) );
check( 'spin: roll wraps instead of overflowing', SM_Bridge_Spin::pick_index( $weights, $total * 3 + 5 ) === SM_Bridge_Spin::pick_index( $weights, 5 ) );

$hits = array_fill( 0, count( $weights ), 0 );
$n    = 200000;
for ( $i = 0; $i < $n; $i++ ) {
	$hits[ SM_Bridge_Spin::pick_index( $weights, random_int( 0, $total - 1 ) ) ]++;
}
$best = 0;
foreach ( $weights as $i => $w ) {
	$expected = ( $w / $total ) * $n;
	$drift    = abs( $hits[ $i ] - $expected ) / max( 1, $expected );
	$best     = max( $best, $drift );
}
check( 'spin: 200k draws stay within 5% of weights', $best < 0.05, 'worst drift ' . round( $best * 100, 2 ) . '%' );

/* ---------- referral codes ---------- */
$codes = [];
for ( $i = 0; $i < 200; $i++ ) {
	$codes[] = SM_Bridge_Referrals::generate_code( $i + 1 );
}
check( 'code: 200 generated codes are unique', count( array_unique( $codes ) ) === 200 );
check( 'code: format is SM + base36 + 3', (bool) preg_match( '/^SM[0-9A-Z]{4,}$/', $codes[0] ), $codes[0] );

echo "\n{$runs} checks, {$fails} failed\n";
exit( $fails > 0 ? 1 : 0 );
