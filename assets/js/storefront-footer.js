// Add the catalog index to both baked and runtime storefront footers.
(() => {
  const categories = [
    ['Home & Living', '3,288', 'home-and-living'],
    ['Health & Beauty', '2,859', 'health-and-beauty'],
    ['Fashion & Apparel', '2,008', 'fashion-and-apparel'],
    ['Electronics & Appliances', '1,594', 'electronics-and-appliances'],
    ['Automotive', '770', 'automotive'],
    ['Tools & DIY', '497', 'tools-and-diy'],
    ['Travel & Outdoor', '439', 'travel-and-outdoor'],
    ['Events & Gifting', '343', 'events-and-gifting'],
    ['Books & Stationery', '336', 'books-and-stationery'],
    ['Personal Care & Beauty', '270', 'personal-care-and-beauty'],
    ['Home, Kitchen & Lifestyle', '187'],
    ['Toys & Games', '160', 'toys-and-games'],
    ['Pets & Animals', '147', 'pets-and-animals'],
    ['Kids Accessories', '133', 'kids-accessories'],
    ['Islamic & Cultural', '121', 'islamic-and-cultural'],
    ['Baby & Kids Accessories', '107', 'baby-and-kids-accessories'],
    ['Smart Gadgets', '86', 'smart-gadgets'],
    ['Groceries', '41', 'groceries'],
    ['Video, Lighting & Content Studio', '38'],
    ['Bags & Handbags', '30', 'bags-and-handbags'],
    ['Apparel & Clothing', '29', 'apparel-and-clothing'],
    ['Airpods & Headsets', '23', 'airpods-and-headsets'],
    ['Kids & Gaming', '23', 'kids-and-gaming'],
    ['Perfume & Fragrances', '12', 'perfume-and-fragrances'],
    ['Chemicals & Raw Materials', '8', 'chemicals-and-raw-materials'],
    ['Digital Marketing Services', '8'],
    ['Packaging Material', '2', 'packaging-material'],
  ];
  const base = new URL('../../', document.currentScript.src);

  function mount() {
    const footer = document.querySelector('footer.smf');
    if (!footer) return false;
    if (footer.querySelector('.smf-storefront-index')) return true;

    const index = document.createElement('section');
    index.className = 'smf-storefront-index smh-wrap';
    index.innerHTML = `<h2>Shop by category</h2><ul class="smf-storefront-categories"></ul>
      <div class="smf-storefront-planner">
        <h2>Trip Planner</h2>
        <ol><li>Where</li><li>When</li><li>Style</li><li>Itinerary</li><li>Contact</li></ol>
        <a href="${new URL('travel/ai-planner/', base)}">Plan your trip</a>
      </div>`;
    const list = index.querySelector('ul');
    for (const [label, count, slug] of categories) {
      const path = slug ? `c/${slug}.html` : `search/?q=${encodeURIComponent(label)}`;
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = new URL(path, base);
      link.textContent = label;
      const total = document.createElement('span');
      total.className = 'smf-category-count';
      total.textContent = count;
      item.append(link, ' ', total);
      list.append(item);
    }
    footer.insertBefore(index, footer.querySelector(':scope > .smf-bottom'));

    const brand = footer.querySelector('.smf-brand');
    if (brand) {
      const line = document.createElement('p');
      line.textContent = 'Everything Milaga, Sasta Milaga. More choices. More smiles.';
      brand.append(line);
    }
    return true;
  }

  if (!mount()) {
    const observer = new MutationObserver(() => { if (mount()) observer.disconnect(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
