<?php
/**
 * Plugin Name: Sasta Milaga product reviews bridge
 * Description: Product reviews for the static single product pages (p/*.html). Public read of approved reviews and a write
 * endpoint that stores every new review as PENDING for moderation in WP admin (Reviews menu). Email addresses are kept
 * private and never returned. Honeypot field, time-to-submit check and a per-IP rate limit guard against spam.
 * Routes: GET /wp-json/sm/v1/product-reviews?slug=<slug>   and   POST /wp-json/sm/v1/product-reviews
 * Undo: delete this file. Reviews already saved stay in WP admin.
 *
 * @package SastaMilaga
 */

defined( 'ABSPATH' ) || exit;

const SMPR_POST_TYPE = 'sm_review';
const SMPR_MAX_PER_HOUR = 5;

add_action( 'init', function () {
	register_post_type(
		SMPR_POST_TYPE,
		array(
			'labels'       => array(
				'name'          => 'Product reviews',
				'singular_name' => 'Product review',
				'all_items'     => 'All reviews',
			),
			'public'       => false,
			'show_ui'      => true,
			'show_in_menu' => true,
			'menu_icon'    => 'dashicons-star-filled',
			'supports'     => array( 'title', 'editor' ),
			'capability_type' => 'post',
			'map_meta_cap'    => true,
		)
	);
} );

add_action( 'rest_api_init', function () {
	register_rest_route(
		'sm/v1',
		'/product-reviews',
		array(
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => 'smpr_list',
				'args'                => array(
					'slug' => array( 'required' => true, 'sanitize_callback' => 'smpr_slug' ),
				),
			),
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => 'smpr_create',
			),
		)
	);
} );

/** Only lowercase letters, digits and dashes: the product page file name without ".html". */
function smpr_slug( $value ) {
	$value = strtolower( (string) $value );
	return preg_match( '/^[a-z0-9-]{1,190}$/', $value ) ? $value : '';
}

/** Origins allowed to call the endpoint from a browser (the live site and the GitHub Pages copy). */
function smpr_allowed_origins() {
	return apply_filters(
		'sm_reviews_allowed_origins',
		array( 'https://sastamilaga.com', 'https://www.sastamilaga.com', 'https://ai-ml-software.github.io' )
	);
}

add_filter( 'rest_pre_serve_request', function ( $served, $result, $request ) {
	if ( 0 !== strpos( $request->get_route(), '/sm/v1/product-reviews' ) ) {
		return $served;
	}
	$origin = isset( $_SERVER['HTTP_ORIGIN'] ) ? esc_url_raw( wp_unslash( $_SERVER['HTTP_ORIGIN'] ) ) : '';
	$origin = untrailingslashit( $origin );
	if ( $origin && in_array( $origin, smpr_allowed_origins(), true ) ) {
		header( 'Access-Control-Allow-Origin: ' . $origin );
		header( 'Vary: Origin' );
	}
	header( 'Access-Control-Allow-Methods: GET, POST, OPTIONS' );
	header( 'Access-Control-Allow-Headers: Content-Type' );
	return $served;
}, 10, 3 );

function smpr_list( WP_REST_Request $request ) {
	$slug = $request->get_param( 'slug' );
	if ( '' === $slug ) {
		return new WP_Error( 'sm_bad_slug', 'Invalid product.', array( 'status' => 400 ) );
	}
	$posts = get_posts(
		array(
			'post_type'      => SMPR_POST_TYPE,
			'post_status'    => 'publish',
			'posts_per_page' => 50,
			'orderby'        => 'date',
			'order'          => 'DESC',
			'meta_key'       => 'product_slug',
			'meta_value'     => $slug,
			'no_found_rows'  => true,
		)
	);
	$items = array();
	$sum   = 0;
	foreach ( $posts as $post ) {
		$rating  = (int) get_post_meta( $post->ID, 'rating', true );
		$sum    += $rating;
		$items[] = array(
			'name'   => $post->post_title,
			'rating' => $rating,
			'text'   => $post->post_content,
			'date'   => get_the_date( 'j M Y', $post ),
		);
	}
	$count = count( $items );
	$response = rest_ensure_response(
		array(
			'count'   => $count,
			'average' => $count ? round( $sum / $count, 1 ) : 0,
			'items'   => $items,
		)
	);
	$response->header( 'Cache-Control', 'public, max-age=300' );
	return $response;
}

function smpr_create( WP_REST_Request $request ) {
	$body = $request->get_json_params();
	$body = is_array( $body ) ? $body : $request->get_params();

	/* Honeypot: real visitors never fill the hidden "website" field. Pretend success so bots learn nothing. */
	if ( ! empty( $body['website'] ) ) {
		return new WP_REST_Response( array( 'ok' => true, 'status' => 'pending' ), 201 );
	}
	/* Time-to-submit: the form sends milliseconds since it opened; under 3 seconds is a bot. */
	if ( isset( $body['elapsed'] ) && (int) $body['elapsed'] < 3000 ) {
		return new WP_Error( 'sm_too_fast', 'Please take a moment to write your review.', array( 'status' => 400 ) );
	}

	$slug   = smpr_slug( $body['slug'] ?? '' );
	$name   = trim( sanitize_text_field( (string) ( $body['name'] ?? '' ) ) );
	$text   = trim( wp_strip_all_tags( (string) ( $body['text'] ?? '' ) ) );
	$rating = (int) ( $body['rating'] ?? 0 );
	$email  = sanitize_email( (string) ( $body['email'] ?? '' ) );

	if ( '' === $slug ) {
		return new WP_Error( 'sm_bad_slug', 'Invalid product.', array( 'status' => 400 ) );
	}
	if ( mb_strlen( $name ) < 2 || mb_strlen( $name ) > 60 ) {
		return new WP_Error( 'sm_bad_name', 'Please enter your name (2 to 60 characters).', array( 'status' => 400 ) );
	}
	if ( $rating < 1 || $rating > 5 ) {
		return new WP_Error( 'sm_bad_rating', 'Please choose a rating from 1 to 5 stars.', array( 'status' => 400 ) );
	}
	if ( mb_strlen( $text ) < 10 || mb_strlen( $text ) > 1000 ) {
		return new WP_Error( 'sm_bad_text', 'Please write 10 to 1000 characters about the product.', array( 'status' => 400 ) );
	}
	if ( ! empty( $body['email'] ) && '' === $email ) {
		return new WP_Error( 'sm_bad_email', 'Please check the email address or leave it empty.', array( 'status' => 400 ) );
	}

	/* Rate limit per IP: store only a salted hash, never the address itself. */
	$ip      = isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '';
	$key     = 'smpr_' . md5( wp_salt( 'auth' ) . $ip );
	$tries   = (int) get_transient( $key );
	if ( $tries >= SMPR_MAX_PER_HOUR ) {
		return new WP_Error( 'sm_rate', 'Too many reviews from this connection. Please try again later.', array( 'status' => 429 ) );
	}
	set_transient( $key, $tries + 1, HOUR_IN_SECONDS );

	$post_id = wp_insert_post(
		array(
			'post_type'    => SMPR_POST_TYPE,
			'post_status'  => 'pending',
			'post_title'   => $name,
			'post_content' => $text,
			'post_author'  => 0,
		),
		true
	);
	if ( is_wp_error( $post_id ) ) {
		return new WP_Error( 'sm_save', 'Could not save your review. Please try again.', array( 'status' => 500 ) );
	}
	update_post_meta( $post_id, 'product_slug', $slug );
	update_post_meta( $post_id, 'rating', $rating );
	update_post_meta( $post_id, 'reviewer_email', $email );

	$admin = get_option( 'admin_email' );
	if ( $admin ) {
		wp_mail(
			$admin,
			'New product review waiting for approval',
			"Product: $slug\nRating: $rating/5\nName: $name\n\n$text\n\nApprove it in WP admin > Product reviews."
		);
	}

	return new WP_REST_Response( array( 'ok' => true, 'status' => 'pending' ), 201 );
}
