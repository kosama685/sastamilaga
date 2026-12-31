<?php
/**
 * Plugin Name: Sasta Milaga country currency (display) and server-side order total
 * Description: Detects the visitor's country on the server, converts USD to the local currency with cached Frankfurter rates, and
 * calculates the payable USD total for a cart. Local amounts are estimates only; the charge is always the USD amount returned here.
 * Source of truth: kosama685/sastamilaga wordpress/mu-plugins/sm-currency.php. Undo: delete this file.
 *
 * GET  /wp-json/sm/v1/currency[?country=SA]  country, currency, rate and every rate the page needs
 * POST /wp-json/sm/v1/order-total            {country, postalCode, items:[{type, id, vkey, qty, url}]}; browser prices are ignored
 *
 * @package SastaMilaga
 */

defined( 'ABSPATH' ) || exit;

const SMCUR_API          = 'https://api.frankfurter.dev/v2/rates?base=USD'; // v1 has only 30 currencies: no PKR, SAR or AED.
const SMCUR_TTL          = 3600;
const SMCUR_MAX_STALE    = 259200; // 72 hours; older rates are not shown.
const SMCUR_FALLBACK     = 'PK';
const SMCUR_NOTE         = 'Prices in local currency are estimates only. The final charge is in USD.';
const SMCUR_SITE         = 'https://sastamilaga.com';
const SMCUR_SUPPLIER     = 'https://sastamilaga-cj-shipping.usamaestonia.workers.dev';
const SMCUR_MARGIN       = 1.2;  // Same margin as assets/js/checkout-pricing.js.
if ( ! defined( 'SMCUR_FLAT_USD' ) ) {
	define( 'SMCUR_FLAT_USD', 10 ); // SM_CONFIG.globalFlatRateUSD. Zero uses live quotes.
}
const SMCUR_FLAT_GRAMS   = 250;  // SM_CONFIG.globalFlatMaxGrams; heavier lines get a live supplier quote.
const SMCUR_LOCAL_FEE    = 250;  // SM_CONFIG.deliveryFee, PKR.
const SMCUR_LOCAL_FREE   = 5000; // SM_CONFIG.freeDeliveryFrom, PKR.

/** ISO 3166-1 country => ISO 4217 currency. Must equal CUR in assets/js/market.js (tools/currency-parity.test.mjs). */
function smcur_map() {
	return array(
		'AD'=>'EUR', 'AE'=>'AED', 'AF'=>'AFN', 'AG'=>'XCD', 'AI'=>'XCD', 'AL'=>'ALL', 'AM'=>'AMD', 'AO'=>'AOA', 'AQ'=>'USD', 'AR'=>'ARS',
		'AS'=>'USD', 'AT'=>'EUR', 'AU'=>'AUD', 'AW'=>'AWG', 'AX'=>'EUR', 'AZ'=>'AZN', 'BA'=>'BAM', 'BB'=>'BBD', 'BD'=>'BDT', 'BE'=>'EUR',
		'BF'=>'XOF', 'BG'=>'EUR', 'BH'=>'BHD', 'BI'=>'BIF', 'BJ'=>'XOF', 'BL'=>'EUR', 'BM'=>'BMD', 'BN'=>'BND', 'BO'=>'BOB', 'BQ'=>'USD',
		'BR'=>'BRL', 'BS'=>'BSD', 'BT'=>'BTN', 'BV'=>'USD', 'BW'=>'BWP', 'BY'=>'BYN', 'BZ'=>'BZD', 'CA'=>'CAD', 'CC'=>'AUD', 'CD'=>'CDF',
		'CF'=>'XAF', 'CG'=>'XAF', 'CH'=>'CHF', 'CI'=>'XOF', 'CK'=>'NZD', 'CL'=>'CLP', 'CM'=>'XAF', 'CN'=>'CNY', 'CO'=>'COP', 'CR'=>'CRC',
		'CU'=>'CUP', 'CV'=>'CVE', 'CW'=>'XCG', 'CX'=>'AUD', 'CY'=>'EUR', 'CZ'=>'CZK', 'DE'=>'EUR', 'DJ'=>'DJF', 'DK'=>'DKK', 'DM'=>'XCD',
		'DO'=>'DOP', 'DZ'=>'DZD', 'EC'=>'USD', 'EE'=>'EUR', 'EG'=>'EGP', 'EH'=>'MAD', 'ER'=>'ERN', 'ES'=>'EUR', 'ET'=>'ETB', 'FI'=>'EUR',
		'FJ'=>'FJD', 'FK'=>'FKP', 'FM'=>'USD', 'FO'=>'DKK', 'FR'=>'EUR', 'GA'=>'XAF', 'GB'=>'GBP', 'GD'=>'XCD', 'GE'=>'GEL', 'GF'=>'EUR',
		'GG'=>'GBP', 'GH'=>'GHS', 'GI'=>'GIP', 'GL'=>'DKK', 'GM'=>'GMD', 'GN'=>'GNF', 'GP'=>'EUR', 'GQ'=>'XAF', 'GR'=>'EUR', 'GS'=>'GBP',
		'GT'=>'GTQ', 'GU'=>'USD', 'GW'=>'XOF', 'GY'=>'GYD', 'HK'=>'HKD', 'HM'=>'USD', 'HN'=>'HNL', 'HR'=>'EUR', 'HT'=>'HTG', 'HU'=>'HUF',
		'ID'=>'IDR', 'IE'=>'EUR', 'IL'=>'ILS', 'IM'=>'GBP', 'IN'=>'INR', 'IO'=>'USD', 'IQ'=>'IQD', 'IR'=>'IRR', 'IS'=>'ISK', 'IT'=>'EUR',
		'JE'=>'GBP', 'JM'=>'JMD', 'JO'=>'JOD', 'JP'=>'JPY', 'KE'=>'KES', 'KG'=>'KGS', 'KH'=>'KHR', 'KI'=>'AUD', 'KM'=>'KMF', 'KN'=>'XCD',
		'KP'=>'KPW', 'KR'=>'KRW', 'KW'=>'KWD', 'KY'=>'KYD', 'KZ'=>'KZT', 'LA'=>'LAK', 'LB'=>'LBP', 'LC'=>'XCD', 'LI'=>'CHF', 'LK'=>'LKR',
		'LR'=>'LRD', 'LS'=>'LSL', 'LT'=>'EUR', 'LU'=>'EUR', 'LV'=>'EUR', 'LY'=>'LYD', 'MA'=>'MAD', 'MC'=>'EUR', 'MD'=>'MDL', 'ME'=>'EUR',
		'MF'=>'EUR', 'MG'=>'MGA', 'MH'=>'USD', 'MK'=>'MKD', 'ML'=>'XOF', 'MM'=>'MMK', 'MN'=>'MNT', 'MO'=>'MOP', 'MP'=>'USD', 'MQ'=>'EUR',
		'MR'=>'MRU', 'MS'=>'XCD', 'MT'=>'EUR', 'MU'=>'MUR', 'MV'=>'MVR', 'MW'=>'MWK', 'MX'=>'MXN', 'MY'=>'MYR', 'MZ'=>'MZN', 'NA'=>'NAD',
		'NC'=>'XPF', 'NE'=>'XOF', 'NF'=>'AUD', 'NG'=>'NGN', 'NI'=>'NIO', 'NL'=>'EUR', 'NO'=>'NOK', 'NP'=>'NPR', 'NR'=>'AUD', 'NU'=>'NZD',
		'NZ'=>'NZD', 'OM'=>'OMR', 'PA'=>'PAB', 'PE'=>'PEN', 'PF'=>'XPF', 'PG'=>'PGK', 'PH'=>'PHP', 'PK'=>'PKR', 'PL'=>'PLN', 'PM'=>'EUR',
		'PN'=>'NZD', 'PR'=>'USD', 'PS'=>'ILS', 'PT'=>'EUR', 'PW'=>'USD', 'PY'=>'PYG', 'QA'=>'QAR', 'RE'=>'EUR', 'RO'=>'RON', 'RS'=>'RSD',
		'RU'=>'RUB', 'RW'=>'RWF', 'SA'=>'SAR', 'SB'=>'SBD', 'SC'=>'SCR', 'SD'=>'SDG', 'SE'=>'SEK', 'SG'=>'SGD', 'SH'=>'SHP', 'SI'=>'EUR',
		'SJ'=>'NOK', 'SK'=>'EUR', 'SL'=>'SLE', 'SM'=>'EUR', 'SN'=>'XOF', 'SO'=>'SOS', 'SR'=>'SRD', 'SS'=>'SSP', 'ST'=>'STN', 'SV'=>'USD',
		'SX'=>'XCG', 'SY'=>'SYP', 'SZ'=>'SZL', 'TC'=>'USD', 'TD'=>'XAF', 'TF'=>'EUR', 'TG'=>'XOF', 'TH'=>'THB', 'TJ'=>'TJS', 'TK'=>'NZD',
		'TL'=>'USD', 'TM'=>'TMT', 'TN'=>'TND', 'TO'=>'TOP', 'TR'=>'TRY', 'TT'=>'TTD', 'TV'=>'AUD', 'TW'=>'TWD', 'TZ'=>'TZS', 'UA'=>'UAH',
		'UG'=>'UGX', 'UM'=>'USD', 'US'=>'USD', 'UY'=>'UYU', 'UZ'=>'UZS', 'VA'=>'EUR', 'VC'=>'XCD', 'VE'=>'VES', 'VG'=>'USD', 'VI'=>'USD',
		'VN'=>'VND', 'VU'=>'VUV', 'WF'=>'XPF', 'WS'=>'WST', 'XK'=>'EUR', 'YE'=>'YER', 'YT'=>'EUR', 'ZA'=>'ZAR', 'ZM'=>'ZMW', 'ZW'=>'ZWG',
	);
}

/** Shopper's choice, then Cloudflare, then the web server's GeoIP, then the fallback. Display only: never used to price an order. */
function smcur_country( $chosen = '' ) {
	$candidates = array( $chosen, $_SERVER['HTTP_CF_IPCOUNTRY'] ?? '', $_SERVER['GEOIP_COUNTRY_CODE'] ?? '' );
	foreach ( $candidates as $code ) {
		$code = strtoupper( trim( (string) $code ) );
		if ( isset( smcur_map()[ $code ] ) ) { // Also rejects Cloudflare's XX (unknown) and T1 (Tor).
			return $code;
		}
	}
	return SMCUR_FALLBACK;
}

function smcur_file() {
	$dir = wp_upload_dir()['basedir'] . '/sm-currency';
	wp_mkdir_p( $dir );
	return $dir . '/rates.json';
}

/** Units of each currency per 1 USD, or null when no usable rate exists. Refreshed hourly; keeps the last good file on failure. */
function smcur_rates() {
	$file  = smcur_file();
	$saved = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null;
	$age   = isset( $saved['at'], $saved['rates']['PKR'] ) ? time() - (int) $saved['at'] : PHP_INT_MAX;
	if ( $age < SMCUR_TTL ) {
		return $saved;
	}
	if ( ! get_transient( 'smcur_try' ) ) { // One refresh attempt per 5 minutes across all visitors.
		set_transient( 'smcur_try', 1, 300 );
		$response = wp_remote_get( SMCUR_API, array( 'timeout' => 8 ) );
		$rows     = is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ? null : json_decode( wp_remote_retrieve_body( $response ), true );
		$wanted   = array_flip( smcur_map() );
		$rates    = array( 'USD' => 1.0 );
		foreach ( is_array( $rows ) ? $rows : array() as $row ) {
			$rate = (float) ( $row['rate'] ?? 0 );
			if ( 'USD' === ( $row['base'] ?? '' ) && isset( $wanted[ $row['quote'] ?? '' ] ) && is_finite( $rate ) && $rate > 0 ) {
				$rates[ $row['quote'] ] = $rate;
			}
		}
		if ( isset( $rates['PKR'], $rates['EUR'] ) ) {
			$saved = array( 'at' => time(), 'rates' => $rates );
			$temp  = $file . '.' . getmypid() . '.tmp';
			if ( false !== file_put_contents( $temp, wp_json_encode( $saved ) ) ) {
				rename( $temp, $file ); // Atomic: readers never see a half-written file.
			}
			return $saved;
		}
	}
	return $age < SMCUR_MAX_STALE ? $saved : null;
}

function smcur_view( $country ) {
	$saved    = smcur_rates();
	$currency = smcur_map()[ $country ];
	$ok       = isset( $saved['rates'][ $currency ] );
	return array(
		'country'  => $country,
		'currency' => $ok ? $currency : 'USD',
		'rate'     => $ok ? $saved['rates'][ $currency ] : 1.0,
		'ratesAt'  => $saved['at'] ?? null,
		'note'     => SMCUR_NOTE,
		'notice'   => $ok ? '' : 'Local currency rates are unavailable right now, so prices are shown in USD.',
	);
}

/** JSON from one of our own services, or WP_Error. Sends a POST when $body is given. */
function smcur_json( $url, $body = null ) {
	$response = $body
		? wp_remote_post( $url, array( 'timeout' => 20, 'headers' => array( 'Content-Type' => 'application/json' ), 'body' => wp_json_encode( $body ) ) )
		: wp_remote_get( $url, array( 'timeout' => 12 ) );
	$data     = is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ? null : json_decode( wp_remote_retrieve_body( $response ), true );
	return is_array( $data ) ? $data : new WP_Error( 'smcur_supplier', 'Supplier prices are unavailable. Request a quotation or try again.', array( 'status' => 503 ) );
}

/** USD unit price and weight of the exact supplier variant. */
function smcur_global_variant( $id, $variant_id ) {
	$product = smcur_json( SMCUR_SUPPLIER . '/api/cj/product?pid=' . rawurlencode( $id ) );
	if ( is_wp_error( $product ) ) {
		return $product;
	}
	foreach ( (array) ( $product['variants'] ?? array() ) as $variant ) {
		if ( (string) ( $variant['vid'] ?? '' ) === $variant_id && (float) ( $variant['price'] ?? 0 ) > 0 ) {
			return array( 'usd' => round( (float) $variant['price'] * SMCUR_MARGIN, 2 ), 'grams' => (float) ( $variant['weight'] ?? 0 ) );
		}
	}
	return new WP_Error( 'smcur_variant', 'A selected global option is no longer available. Choose it again on its product page.', array( 'status' => 409 ) );
}

/** Cheapest live supplier rate in USD for the lines above the flat-rate weight. */
function smcur_freight( $lines, $country, $postal ) {
	$quote = smcur_json( SMCUR_SUPPLIER . '/api/cj/shipping', array( 'country' => $country, 'zip' => $postal, 'items' => $lines ) );
	if ( is_wp_error( $quote ) ) {
		return $quote;
	}
	$prices = array_filter( array_column( (array) ( $quote['methods'] ?? array() ), 'price' ), 'is_numeric' );
	if ( ! $prices || ! empty( $quote['unavailable'] ) || 'USD' !== ( $quote['currency'] ?? '' ) || ( $quote['country'] ?? '' ) !== $country ) {
		return new WP_Error( 'smcur_freight', 'No carrier rate is available for this destination. Request a quotation; no payment is due.', array( 'status' => 409 ) );
	}
	return (float) min( $prices );
}

/** PKR unit price published on the product page. An option can cost more than the page price, so options need a quotation. */
function smcur_local_unit( $url, $variant_id ) {
	if ( '' !== $variant_id || ! preg_match( '#^' . preg_quote( SMCUR_SITE, '#' ) . '/p/[a-z0-9-]+\.html$#', $url ) ) {
		return new WP_Error( 'smcur_local', 'A selected local option needs a price quotation.', array( 'status' => 409 ) );
	}
	$response = wp_remote_get( $url, array( 'timeout' => 12, 'redirection' => 0 ) );
	$html     = 200 === (int) wp_remote_retrieve_response_code( $response ) ? wp_remote_retrieve_body( $response ) : '';
	preg_match_all( '#<script[^>]*application/ld\+json[^>]*>(.*?)</script>#s', $html, $blocks );
	foreach ( $blocks[1] as $block ) {
		$data = json_decode( $block, true );
		foreach ( $data['@graph'] ?? array( $data ) as $node ) {
			$offer = $node['offers'] ?? array();
			if ( 'Product' === ( $node['@type'] ?? '' ) && 'PKR' === ( $offer['priceCurrency'] ?? '' ) && (float) ( $offer['price'] ?? 0 ) > 0 && false !== strpos( $offer['availability'] ?? '', 'InStock' ) ) {
				return (float) $offer['price'];
			}
		}
	}
	return new WP_Error( 'smcur_local', 'A local product price could not be confirmed. Request a quotation.', array( 'status' => 409 ) );
}

/** The payable total. Same rules and field names as SMCheckoutPricing.quote() in assets/js/checkout-pricing.js. */
function smcur_order_total( $items, $country, $postal ) {
	$country = strtoupper( (string) $country );
	if ( ! isset( smcur_map()[ $country ] ) || ! is_array( $items ) || ! $items || count( $items ) > 20 ) {
		return new WP_Error( 'smcur_request', 'Choose a destination and between 1 and 20 products.', array( 'status' => 400 ) );
	}
	$local = 0.0;
	$usd   = 0.0;
	$shipping = 0.0;
	$heavy    = array();
	$priced   = array();
	foreach ( $items as $item ) {
		$item = (array) $item;
		$id   = (string) ( $item['id'] ?? '' );
		$vkey = (string) ( $item['vkey'] ?? '' );
		$qty  = filter_var( $item['qty'] ?? null, FILTER_VALIDATE_INT, array( 'options' => array( 'min_range' => 1, 'max_range' => 99 ) ) );
		$is_global = 'cj' === ( $item['type'] ?? '' );
		if ( ! $qty || ! preg_match( '/^[A-Za-z0-9_-]{1,128}$/', $id ) ) {
			return new WP_Error( 'smcur_request', 'A cart line is invalid.', array( 'status' => 400 ) );
		}
		if ( ! $is_global && 'PK' !== $country ) {
			return new WP_Error( 'smcur_local', 'Delivery for local items outside Pakistan needs a quotation.', array( 'status' => 409 ) );
		}
		$unit = $is_global ? smcur_global_variant( $id, $vkey ) : smcur_local_unit( (string) ( $item['url'] ?? '' ), $vkey );
		if ( is_wp_error( $unit ) ) {
			return $unit;
		}
		if ( $is_global ) {
			$grams    = $unit['grams'] * $qty;
			$usd     += $unit['usd'] * $qty;
			$priced[] = array( 'pid' => $id, 'vid' => $vkey, 'qty' => $qty, 'unitUSD' => $unit['usd'] );
			if ( SMCUR_FLAT_USD && $grams > 0 && $grams <= SMCUR_FLAT_GRAMS ) {
				$shipping += SMCUR_FLAT_USD;
			} else {
				$heavy[] = array( 'pid' => $id, 'vid' => $vkey, 'qty' => $qty );
			}
		} else {
			$local += $unit * $qty;
		}
	}
	$postal  = substr( sanitize_text_field( $postal ), 0, 12 );
	$service = $shipping ? array( 'flat rate' ) : array();
	if ( $heavy ) {
		$freight = smcur_freight( $heavy, $country, $postal );
		if ( is_wp_error( $freight ) ) {
			return $freight;
		}
		$shipping += $freight;
		$service[] = 'current carrier rate';
	}
	$saved = smcur_rates();
	if ( $local > 0 && ! isset( $saved['rates']['PKR'] ) ) {
		return new WP_Error( 'smcur_rate', 'A recent PKR to USD rate is unavailable. Request a quotation or choose cash on delivery.', array( 'status' => 503 ) );
	}
	$delivery  = $local > 0 && $local < SMCUR_LOCAL_FREE ? SMCUR_LOCAL_FEE : 0;
	$rate      = $local > 0 ? 1 / $saved['rates']['PKR'] : null;
	$local_usd = $local > 0 ? round( ( $local + $delivery ) * $rate, 2 ) : 0;
	$shipping  = round( $shipping, 2 );
	$total     = round( $local_usd + $usd + $shipping, 2 );
	$view      = smcur_view( $country );
	return array(
		'totalUSD'       => $total,
		'localSubtotal'  => round( $local, 2 ),
		'localShipping'  => $delivery,
		'localUSD'       => $local_usd,
		'rate'           => $rate,
		'rateAt'         => $local > 0 ? $saved['at'] * 1000 : null,
		'globalSubtotal' => round( $usd, 2 ),
		'globalShipping' => $shipping,
		'service'        => implode( ' + ', $service ),
		'items'          => $priced,
		'country'        => $country,
		'postalCode'     => $postal,
		'estimate'       => 'USD' === $view['currency'] ? null : array( 'currency' => $view['currency'], 'amount' => round( $total * $view['rate'], 2 ) ),
		'note'           => $view['notice'] ? $view['notice'] : SMCUR_NOTE,
	);
}

function smcur_respond( $data ) {
	if ( is_wp_error( $data ) ) {
		return $data;
	}
	$response = rest_ensure_response( $data );
	$response->header( 'Cache-Control', 'private, no-store' ); // Differs per visitor country; a shared cache must not keep it.
	return $response;
}

add_action( 'rest_api_init', function () {
	register_rest_route( 'sm/v1', '/currency', array(
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'callback'            => function ( $request ) {
			$saved = smcur_rates();
			return smcur_respond( smcur_view( smcur_country( $request->get_param( 'country' ) ) ) + array( 'rates' => $saved['rates'] ?? null ) );
		},
	) );
	register_rest_route( 'sm/v1', '/order-total', array(
		'methods'             => 'POST',
		'permission_callback' => '__return_true',
		'callback'            => function ( $request ) {
			// Each quote calls the supplier: limit one visitor to 20 per 5 minutes.
			$key  = 'smcur_q_' . md5( $_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '' );
			$used = (int) get_transient( $key );
			if ( $used >= 20 ) {
				return new WP_Error( 'smcur_limit', 'Too many price checks. Try again in a few minutes.', array( 'status' => 429 ) );
			}
			set_transient( $key, $used + 1, 300 );
			return smcur_respond( smcur_order_total( $request->get_param( 'items' ), $request->get_param( 'country' ), (string) $request->get_param( 'postalCode' ) ) );
		},
	) );
} );
