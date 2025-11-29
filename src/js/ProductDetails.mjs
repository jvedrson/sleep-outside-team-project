import { getLocalStorage, setLocalStorage, updateCartCount, alertMessage } from "./utils.mjs";

export default class ProductDetails {
  constructor(productId, dataSource) {
    this.productId = productId;
    this.product = {};
    this.dataSource = dataSource;
  }

  async init() {
    this.product = await this.dataSource.findProductById(this.productId);

    this.renderProductDetails();

    document
      .getElementById("addToCart")
      .addEventListener("click", this.addProductToCart.bind(this));
  }

  addProductToCart() {
    const currentCart = getLocalStorage("so-cart") || [];
    const existingItemIndex = currentCart.findIndex(
      (item) => item.Id === this.product.Id
    );

    if (existingItemIndex !== -1) {
      const existingItem = currentCart[existingItemIndex];
      existingItem.quantity = (existingItem.quantity || 1) + 1;
    } else {
      const newItem = { ...this.product, quantity: 1 };
      currentCart.push(newItem);
    }

    setLocalStorage("so-cart", currentCart);
    updateCartCount();
    
    // Show success message
    alertMessage(`${this.product.NameWithoutBrand} added to cart!`, false);
  }

  renderProductDetails() {
    const productSection = document.querySelector(".product-detail");

    if (!this.product) {
      productSection.innerHTML = "<p>Product not found</p>";
      return;
    }

    // Image fallback logic
    const imageUrl =
      this.product.Images?.PrimaryLarge ||
      this.product.Images?.PrimaryMedium ||
      this.product.Image ||
      "images/placeholder.png";

    // Check if the product has extra images
    let hasExtraImages = false;
    if (this.product.Images && this.product.Images.ExtraImages) {
      if (Array.isArray(this.product.Images.ExtraImages)) {
        if (this.product.Images.ExtraImages.length > 0) {
          hasExtraImages = true;
        }
      }
    }

    // Build all images
    let allImages = [];
    if (hasExtraImages) {
      // First, add the main image
      allImages.push({
        src: imageUrl,
        title: "Main View"
      });
      
      // Then, add all the extra images
      for (let i = 0; i < this.product.Images.ExtraImages.length; i++) {
        let extraImg = this.product.Images.ExtraImages[i];
        let imgTitle = "Alternate View";
        if (extraImg.Title) {
          imgTitle = extraImg.Title;
        }
        allImages.push({
          src: extraImg.Src,
          title: imgTitle
        });
      }
    }

    // Generate the HTML for the image section
    let imageHTML = "";
    if (hasExtraImages) {
      // Build HTML for carousel slides
      let carouselImagesHTML = "";
      for (let i = 0; i < allImages.length; i++) {
        let img = allImages[i];
        let activeClass = "";
        if (i === 0) {
          activeClass = "active";
        }
        carouselImagesHTML += `
          <div class="carousel-slide ${activeClass}" data-index="${i}">
            <img src="${img.src}" alt="${img.title}" />
          </div>
        `;
      }

      // Build HTML for thumbnail buttons
      let carouselThumbnailsHTML = "";
      for (let i = 0; i < allImages.length; i++) {
        let img = allImages[i];
        let activeClass = "";
        if (i === 0) {
          activeClass = "active";
        }
        carouselThumbnailsHTML += `
          <button class="carousel-thumbnail ${activeClass}" 
                  data-index="${i}" 
                  aria-label="View ${img.title}">
            <img src="${img.src}" alt="${img.title}" />
          </button>
        `;
      }

      // Put it all together
      imageHTML = `
        <div class="product-carousel divider">
          <div class="carousel-container">
            <button class="carousel-btn carousel-btn-prev" aria-label="Previous image">‹</button>
            <div class="carousel-slides">
              ${carouselImagesHTML}
            </div>
            <button class="carousel-btn carousel-btn-next" aria-label="Next image">›</button>
          </div>
          <div class="carousel-thumbnails">
            ${carouselThumbnailsHTML}
          </div>
        </div>
      `;
    } else {
      // Just show a single image
      imageHTML = `<img class="divider" src="${imageUrl}" alt="${this.product.Name}" />`;
    }

    // Color name handling
    const colorName =
      this.product.Colors && this.product.Colors.length > 0
        ? this.product.Colors[0].ColorName
        : "";

    // Discount flag logic
    let discountHTML = "";
    const original = this.product.SuggestedRetailPrice;
    const final = this.product.FinalPrice;

    if (Number(original) > Number(final)) {
      const amountOff = original - final;
      const percentOff = ((amountOff / original) * 100).toFixed(0);

      discountHTML = `
        <p class="discount-flag">You save $${amountOff.toFixed(2)} (${percentOff}% off)</p>
      `;
    }

    productSection.innerHTML = `
      <h3>${this.product.Brand.Name}</h3>
      <h2 class="divider">${this.product.NameWithoutBrand}</h2>

      ${imageHTML}

      <p class="product-card__price">$${final.toFixed(2)}</p>

      ${discountHTML}

      ${colorName ? `<p class="product__color">${colorName}</p>` : ""}

      <p class="product__description">
        ${this.product.DescriptionHtmlSimple || ""}
      </p>

      <div class="product-detail__add">
        <button id="addToCart" data-id="${this.product.Id}">Add to Cart</button>
      </div>
    `;

    // Initialize carousel if it exists
    if (hasExtraImages) {
      this.initCarousel();
    }
  }

  initCarousel() {
    // Get all the elements we need
    const slides = document.querySelectorAll(".carousel-slide");
    const thumbnails = document.querySelectorAll(".carousel-thumbnail");
    const prevBtn = document.querySelector(".carousel-btn-prev");
    const nextBtn = document.querySelector(".carousel-btn-next");
    
    // Keep track of which image is currently showing
    let currentIndex = 0;
    let totalSlides = slides.length;

    // Function to show a specific slide
    const showSlide = (index) => {
      // Hide all slides by removing the active class
      for (let i = 0; i < slides.length; i++) {
        slides[i].classList.remove("active");
      }
      
      // Remove active class from all thumbnails
      for (let i = 0; i < thumbnails.length; i++) {
        thumbnails[i].classList.remove("active");
      }

      // Show the selected slide by adding the active class
      slides[index].classList.add("active");
      
      // Highlight the corresponding thumbnail
      thumbnails[index].classList.add("active");
      
      // Update the current index
      currentIndex = index;
    };

    // Handle click on previous button
    if (prevBtn) {
      prevBtn.addEventListener("click", function() {
        let newIndex = currentIndex - 1;
        if (newIndex < 0) {
          newIndex = totalSlides - 1;
        }
        showSlide(newIndex);
      });
    }

    // Handle click on next button
    if (nextBtn) {
      nextBtn.addEventListener("click", function() {
        let newIndex = currentIndex + 1;
        if (newIndex >= totalSlides) {
          newIndex = 0;
        }
        showSlide(newIndex);
      });
    }

    // Handle clicks on thumbnail images
    for (let i = 0; i < thumbnails.length; i++) {
      thumbnails[i].addEventListener("click", function() {
        showSlide(i);
      });
    }
  }
}
