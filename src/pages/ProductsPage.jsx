import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  ArrowRight, Search, ShieldCheck, CheckCircle2, Star, HeadphonesIcon,
  Eye, X, Check, Sparkles, Tag
} from "lucide-react";
import CategorySeoContent from "../components/CategorySeoContent";
import { formatProductPrice } from "../utils/priceFormatter";
import { getProductSlug } from "../utils/slug.js";
import { matchKeywords, extractSearchableText } from "../utils/searchHelper";
import "./ProductsPage.css";

export default function ProductsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const catFromUrl = searchParams.get("cat");
  const searchFromUrl = searchParams.get("search");

  const [activeCategory, setActiveCategory] = useState(catFromUrl || "all");
  const [searchQuery, setSearchQuery] = useState(searchFromUrl || "");
  const [dbProducts, setDbProducts] = useState(() => {
    try {
      const cached = localStorage.getItem("boss_cached_products");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((p) => p.code !== "BD-900" && !/BD-900/i.test(p.code));
        }
      }
    } catch (e) {}
    return [];
  });

  useEffect(() => {
    if (catFromUrl) {
      setActiveCategory(catFromUrl);
    } else if (searchFromUrl === null) {
      setActiveCategory("all");
    }
    if (searchFromUrl !== null) {
      setSearchQuery(searchFromUrl);
    } else {
      setSearchQuery("");
    }
  }, [catFromUrl, searchFromUrl]);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || "";
    fetch(`${apiUrl}/api/products`, { cache: "no-store" })
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success && Array.isArray(resData.data)) {
          const clean = resData.data.filter((p) => p.code !== "BD-900" && !/BD-900/i.test(p.code));
          setDbProducts(clean);
          try {
            localStorage.setItem("boss_cached_products", JSON.stringify(clean));
          } catch (e) {}
        }
      })
      .catch((err) => console.error("Products API error:", err));
  }, []);

  const categories = [
    { id: "all", label: "TẤT CẢ" },
    { id: "cuacuon", label: "CỬA CUỐN" },
    { id: "phukien", label: "PHỤ KIỆN CỬA" },
    { id: "cuakeo", label: "CỬA KÉO" },
    { id: "cuatudong", label: "CỔNG & CỬA" },
  ];

  const productList = dbProducts.filter(
    (p) => p.code !== "BD-900" && !/BD-900/i.test(p.code)
  );

  const productSearchFields = [
    "title",
    "code",
    "description",
    "category",
    "categoryName",
    "subCategory",
    "specs",
    "badge",
    "price",
    "businessStatus",
    "details"
  ];

  const filteredProducts = (() => {
    const hasSearch = Boolean(searchQuery && searchQuery.trim());
    if (!hasSearch) {
      return activeCategory === "all"
        ? productList
        : productList.filter((item) => item.category === activeCategory);
    }

    // Khi có từ khóa tìm kiếm:
    // 1. Lọc trong danh mục đang chọn trước
    const categoryFiltered = activeCategory === "all"
      ? productList
      : productList.filter((item) => item.category === activeCategory);

    const matchesInCat = categoryFiltered.filter((item) => {
      const text = extractSearchableText(item, productSearchFields);
      return matchKeywords(text, searchQuery);
    });

    if (matchesInCat.length > 0 || activeCategory === "all") {
      return matchesInCat;
    }

    // 2. Tự động tìm kiếm trên toàn bộ sản phẩm nếu danh mục hiện tại không có, đảm bảo không bỏ sót sản phẩm nào
    return productList.filter((item) => {
      const text = extractSearchableText(item, productSearchFields);
      return matchKeywords(text, searchQuery);
    });
  })();

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, index) => {
        if (entry.isIntersecting) {
          // Optional: Add a slight delay based on the index of the intersected batch
          // so if multiple items enter at once, they stagger slightly
          setTimeout(() => {
            entry.target.classList.add('is-visible');
          }, index * 100);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

    const elements = document.querySelectorAll('.product-page-card');
    elements.forEach(el => observer.observe(el));

    return () => observer.disconnect();
  }, [filteredProducts]);

  // 3D Parallax Tilt Handler
  const handleCardMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;

    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-10px) scale(1.02)`;
  };

  const handleCardMouseLeave = (e) => {
    const card = e.currentTarget;
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)`;
  };

  return (
    <div className="products-page-container">
      {/* 1. HERO PAGE BANNER */}
      <section className="products-hero-banner">
        <div className="container hero-banner-content">
          <div className="banner-badge">
            <Sparkles size={16} /> DẢI SẢN PHẨM CHÍNH HÃNG 100%
          </div>
          <h1>DANH MỤC <span className="text-gold">SẢN PHẨM</span></h1>
          <p className="hero-banner-desc">
            <span className="desc-desktop">
              Cung cấp giải pháp Cửa Cuốn – Cửa Tự Động – Barrier & Cổng – Nhôm Kính Cao Cấp chuẩn Châu Âu cho mọi kiến trúc Việt.
            </span>
            <span className="desc-mobile">
              Cửa cuốn, cửa kéo & cổng tự động chính hãng chuẩn Châu Âu.
            </span>
          </p>

          {/* Search Box inside Hero */}
          <div className="search-filter-box">
            <div className="search-input-wrapper">
              <Search size={20} className="search-icon" />
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm (Ví dụ: Cửa cuốn, Cửa trượt, Xingfa)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="clear-btn" onClick={() => setSearchQuery("")}>
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. MAIN CATALOG SECTION */}
      <section className="products-catalog-section section-padding">
        <div className="container">

          {/* Category Filter Pills */}
          <div className="catalog-category-bar">
            <div className="category-pills">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  className={`pill-btn ${activeCategory === cat.id ? "active" : ""}`}
                  onClick={() => setActiveCategory(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="results-count">
              Hiển thị <strong>{filteredProducts.length}</strong> sản phẩm
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length > 0 ? (
            <div className="products-page-grid" key={activeCategory + searchQuery}>
              {filteredProducts.map((product, index) => (
                <div
                  key={product._id || product.id || index}
                  className="product-page-card"
                  style={{ "--card-index": index }}
                  onMouseMove={handleCardMouseMove}
                  onMouseLeave={handleCardMouseLeave}
                  onClick={() => {
                    const { icon, ...serializableProduct } = product;
                    const targetSlug = getProductSlug(product);
                    navigate(`/san-pham/${targetSlug}`, { state: { product: serializableProduct } });
                  }}
                >
                  <div className="card-image-wrap">
                    <img src={product.image} alt={product.title} />
                    {product.badge && !/hot/i.test(product.badge) && (
                      <span className="product-badge">{product.badge}</span>
                    )}
                    <span className="product-code-tag">{product.code}</span>
                    <div className="card-overlay-btn">
                      <Eye size={20} /> Xem chi tiết
                    </div>
                  </div>

                  <div className="card-details">
                    <div className="card-header-icon">
                      <h3>{product.title}</h3>
                    </div>
                    {product.price && <div className="product-price">{formatProductPrice(product.price, product.category)}</div>}

                    <div className="card-specs-mini">
                      {(product.specs || []).slice(0, 2).map((s, idx) => (
                        <div key={idx} className="mini-spec-tag">
                          <Check size={13} /> {s}
                        </div>
                      ))}
                    </div>

                    <div className="card-footer-actions">
                      <button className="btn-detail-view" onClick={(e) => {
                        e.stopPropagation();
                        const { icon, ...serializableProduct } = product;
                        const targetSlug = getProductSlug(product);
                        navigate(`/san-pham/${targetSlug}`, { state: { product: serializableProduct } });
                      }}>
                        <span className="btn-text-desktop">XEM CHI TIẾT</span>
                        <span className="btn-text-mobile">Chi tiết</span>
                        <ArrowRight size={14} />
                      </button>
                      <button
                        className="btn-quick-call"
                        onClick={(e) => {
                          e.stopPropagation();
                          const { icon, ...serializableProduct } = product;
                          navigate(`/bang-gia/${product.code || product.id}`, { state: { product: serializableProduct } });
                        }}
                        title={`Xem bảng báo giá chi tiết sản phẩm ${product.code || product.title}`}
                      >
                        <Tag size={14} /> Báo giá
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-products-found">
              <Search size={48} className="empty-icon" />
              <h3>Không tìm thấy sản phẩm phù hợp</h3>
              <p>Thử tìm kiếm với từ khoá khác hoặc chọn lại danh mục sản phẩm.</p>
              <button className="btn-reset-filter" onClick={() => { setActiveCategory("all"); setSearchQuery(""); }}>
                Xem tất cả sản phẩm
              </button>
            </div>
          )}

          {/* 3. CHUYÊN SÂU NỘI DUNG SEO BÁN HÀNG THEO DANH MỤC */}
          <CategorySeoContent activeCategory={activeCategory} />

          {/* 4. GUARANTEE BAR */}
          <div className="catalog-guarantee-bar">
            <div className="guarantee-item">
              <ShieldCheck size={32} className="g-icon" />
              <div>
                <h4>Chính hãng 100%</h4>
                <p>Nhập khẩu có chứng nhận C/O, C/Q đầy đủ</p>
              </div>
            </div>
            <div className="guarantee-item">
              <CheckCircle2 size={32} className="g-icon gold" />
              <div>
                <h4>Bảo hành 10 năm</h4>
                <p>Bảo trì tận nơi, hỗ trợ kỹ thuật 24/7</p>
              </div>
            </div>
            <div className="guarantee-item">
              <Star size={32} className="g-icon red" />
              <div>
                <h4>Lắp đặt 24h</h4>
                <p>Thi công nhanh gọn, chuẩn quy trình kĩ thuật</p>
              </div>
            </div>
            <div className="guarantee-item">
              <HeadphonesIcon size={32} className="g-icon" />
              <div>
                <h4>Tư vấn miễn phí</h4>
                <p>Khảo sát tận công trình hoàn toàn miễn phí</p>
              </div>
            </div>
          </div>

        </div>
      </section>


    </div>
  );
}
