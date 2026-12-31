<?php
// Offline checks for wordpress/mu-plugins/sm-currency.php with WordPress and the network stubbed. Run: php tools/sm-currency.test.php
// With --live it also prices one real cart line against the published services (read-only).
define( 'ABSPATH', __DIR__ );
class WP_Error { public $code, $message; function __construct( $c, $m = '', $d = array() ) { $this->code = $c; $this->message = $m; } }
$GLOBALS['dir'] = sys_get_temp_dir() . '/smcur-' . getmypid(); $GLOBALS['tr'] = array(); $GLOBALS['http'] = null; $GLOBALS['calls'] = 0;
function add_action() {} function is_wp_error( $x ) { return $x instanceof WP_Error; }
function wp_upload_dir() { return array( 'basedir' => $GLOBALS['dir'] ); } function wp_mkdir_p( $d ) { return is_dir( $d ) || mkdir( $d, 0777, true ); }
function get_transient( $k ) { return $GLOBALS['tr'][ $k ] ?? false; } function set_transient( $k, $v ) { $GLOBALS['tr'][ $k ] = $v; }
function wp_json_encode( $x ) { return json_encode( $x ); } function sanitize_text_field( $x ) { return trim( strip_tags( $x ) ); }
function wp_remote_get( $url ) { ++$GLOBALS['calls']; return ( $GLOBALS['http'] )( $url ); }
function wp_remote_post( $url, $args ) { return ( $GLOBALS['post'] )( $url, json_decode( $args['body'], true ) ); }
function wp_remote_retrieve_response_code( $r ) { return is_wp_error( $r ) ? '' : $r[0]; } function wp_remote_retrieve_body( $r ) { return is_wp_error( $r ) ? '' : $r[1]; }
$zero_flat = in_array( '--zero-flat', $argv, true );
if ( $zero_flat ) { define( 'SMCUR_FLAT_USD', 0 ); }
require __DIR__ . '/../wordpress/mu-plugins/sm-currency.php';
function ok( $cond, $name ) { echo ( $cond ? 'ok   ' : 'FAIL ' ) . $name . "\n"; if ( ! $cond ) { $GLOBALS['failed'] = true; } }
register_shutdown_function( function () {
	array_map( 'unlink', glob( $GLOBALS['dir'] . '/sm-currency/*' ) );
	rmdir( $GLOBALS['dir'] . '/sm-currency' );
	rmdir( $GLOBALS['dir'] );
} );
$rates = array( array( 'base' => 'USD', 'quote' => 'PKR', 'rate' => 275.0 ), array( 'base' => 'USD', 'quote' => 'EUR', 'rate' => 0.9 ), array( 'base' => 'USD', 'quote' => 'SAR', 'rate' => 3.75 ) );
$page  = '<script type="application/ld+json">{"@type":"Product","offers":{"priceCurrency":"PKR","price":"1000","availability":"https://schema.org/InStock"}}</script>';
$up    = function ( $url ) use ( $rates, $page ) {
	if ( strpos( $url, 'frankfurter' ) ) { return array( 200, json_encode( $rates ) ); }
	if ( strpos( $url, '/api/cj/product' ) ) { return array( 200, '{"variants":[{"vid":"V1","price":5,"weight":50},{"vid":"V2","price":7.5,"weight":490}]}' ); }
	return array( 200, $page );
};
$GLOBALS['http'] = $up;
$GLOBALS['post'] = function ( $url, $b ) { $GLOBALS['quoted'] = $b['items']; return array( 200, json_encode( array( 'currency' => 'USD', 'country' => $b['country'], 'methods' => array( array( 'name' => 'Fast', 'price' => 90 ), array( 'name' => 'Packet', 'price' => 80.1 ) ) ) ) ); };

ok( count( smcur_map() ) >= 249, 'every ISO country is mapped (' . count( smcur_map() ) . ')' );
$_SERVER = array( 'HTTP_CF_IPCOUNTRY' => 'SA', 'GEOIP_COUNTRY_CODE' => 'DE' );
ok( 'SA' === smcur_country(), 'Cloudflare country wins' ); ok( 'GB' === smcur_country( 'gb' ), 'shopper choice overrides detection' );
$_SERVER['HTTP_CF_IPCOUNTRY'] = 'XX'; ok( 'DE' === smcur_country(), 'unknown Cloudflare country falls back to GeoIP' );
$_SERVER = array(); ok( 'PK' === smcur_country(), 'fallback country' );

$v = smcur_view( 'SA' ); ok( 'SAR' === $v['currency'] && 3.75 === $v['rate'] && '' === $v['notice'], 'local rate from the API' );
$n = $GLOBALS['calls']; smcur_view( 'PK' ); ok( $n === $GLOBALS['calls'], 'second read uses the JSON file' );

$cart = array( array( 'type' => 'cj', 'id' => 'P1', 'vkey' => 'V1', 'qty' => 3, 'unit' => 0.01 ), array( 'type' => 'cj', 'id' => 'P1', 'vkey' => 'V2', 'qty' => 1 ) );
if ( $zero_flat ) {
	$t = smcur_order_total( array( $cart[0] ), 'SA', '12345' );
	ok( array( array( 'pid' => 'P1', 'vid' => 'V1', 'qty' => 3 ) ) === ( $GLOBALS['quoted'] ?? null ), 'zero flat rate quotes the eligible 150 g line' );
	ok( 80.1 === ( $t['globalShipping'] ?? null ) && 98.1 === ( $t['totalUSD'] ?? null ), 'the carrier rate is included in the USD total' );
	exit( empty( $GLOBALS['failed'] ) ? 0 : 1 );
}
$t    = smcur_order_total( $cart, 'SA', '12345' );
ok( 117.1 === $t['totalUSD'] && 90.1 === $t['globalShipping'], 'global total: 3x6 + 9 + 10 flat (150 g) + 80.10 live (490 g); browser price ignored' );
ok( array( array( 'pid' => 'P1', 'vid' => 'V2', 'qty' => 1 ) ) === $GLOBALS['quoted'], 'only the heavy line is quoted' );
ok( 'SAR' === $t['estimate']['currency'] && 439.13 === $t['estimate']['amount'], 'estimate accompanies the USD total' );
$local = array( array( 'type' => 'local', 'id' => 'hhc-1', 'vkey' => '', 'qty' => 2, 'url' => 'https://sastamilaga.com/p/x-1.html' ) );
$t     = smcur_order_total( $local, 'PK', '' ); ok( 8.18 === $t['totalUSD'] && 250 === $t['localShipping'], 'local: (2000 + 250) PKR in USD' );
ok( is_wp_error( smcur_order_total( $local, 'SA', '' ) ), 'local items are not sold abroad' );
$local[0]['url'] = 'https://evil.example/p/x.html'; ok( is_wp_error( smcur_order_total( $local, 'PK', '' ) ), 'foreign price URL refused' );
$post = $GLOBALS['post']; $GLOBALS['post'] = function () { return array( 200, '{"currency":"USD","country":"SA","methods":[{"name":"Packet","price":5}],"unavailable":["P1"]}' ); };
ok( is_wp_error( smcur_order_total( $cart, 'SA', '' ) ), 'a rate that leaves out an item is refused' );
$GLOBALS['post'] = function () { return array( 200, '{"currency":"USD","country":"SA","methods":[]}' ); };
ok( is_wp_error( smcur_order_total( $cart, 'SA', '' ) ), 'no carrier rate for a heavy line: quotation, never the flat rate' ); $GLOBALS['post'] = $post;
$cart[0]['qty'] = 0; ok( is_wp_error( smcur_order_total( $cart, 'SA', '' ) ), 'bad quantity refused' );
$cart[0]['qty'] = 1; $cart[0]['vkey'] = 'NOPE'; ok( is_wp_error( smcur_order_total( $cart, 'SA', '' ) ), 'unknown option refused, never substituted' );

$GLOBALS['http'] = function () { return new WP_Error( 'down' ); };
$age = function ( $s ) { $GLOBALS['tr'] = array(); $d = json_decode( file_get_contents( smcur_file() ), true ); $d['at'] = time() - $s; file_put_contents( smcur_file(), json_encode( $d ) ); };
$age( 7200 ); ok( 'SAR' === smcur_view( 'SA' )['currency'], 'API down: last good rates still used' );
$age( 300000 ); $v = smcur_view( 'SA' ); ok( 'USD' === $v['currency'] && 1.0 === $v['rate'] && $v['notice'], 'API down and rates too old: USD with a notice' );

if ( in_array( '--live', $argv, true ) ) {
	$GLOBALS['tr'] = array();
	$GLOBALS['http'] = function ( $u ) { $b = @file_get_contents( $u, false, stream_context_create( array( 'http' => array( 'timeout' => 15, 'user_agent' => 'Mozilla/5.0' ) ) ) ); return false === $b ? new WP_Error( 'down' ) : array( 200, $b ); };
	$age( 7200 ); $saved = smcur_rates();
	ok( ! array_diff( array_unique( array_values( smcur_map() ) ), array_keys( $saved['rates'] ) ), 'live: Frankfurter v2 covers every mapped currency (' . count( $saved['rates'] ) . ')' );
	$u = 'https://sastamilaga.com/p/imran-khan-face-masks-plastic-masks-for-boys-and-girls-trending-masks-high-quali-hhc-1768379.html';
	echo json_encode( smcur_order_total( array( array( 'type' => 'local', 'id' => 'hhc-1768379', 'qty' => 1, 'url' => $u ) ), 'PK', '' ) ) . "\n";
}
exit( empty( $GLOBALS['failed'] ) ? 0 : 1 );
