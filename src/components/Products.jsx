import React, { useEffect, useRef, useState, useMemo } from "react";
import { ArrowRight, Home, Eye, Play, Volume2, VolumeX } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { getProductSlug } from "../utils/slug.js";
import { getProductCardDescription } from "../utils/productDescriptionHelper";

export default function Products() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("all");
  const [isMuted, setIsMuted] = useState(true);
  const [dbProducts, setDbProducts] = useState(() => {
    try {
      const cached = localStorage.getItem("boss_cached_products");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          return parsed.filter((p) => p.code !== "BD-900" && !/BD-900/i.test(p.code));
        }
      }
    } catch (e) {}
    return [];
  });
  const mobileVideoRef = useRef(null);
  const sectionRef = useRef(null);

  const toggleSound = (e) => {
    e.stopPropagation();
    if (mobileVideoRef.current) {
      mobileVideoRef.current.muted = !mobileVideoRef.current.muted;
      setIsMuted(mobileVideoRef.current.muted);
    }
  };

  // Tải danh sách sản phẩm thực tế từ backend API (MongoDB)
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
      .catch(() => null);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        }
      });
    }, {
      threshold: 0.1,
      rootMargin: "0px 0px -50px 0px"
    });

    const cards = document.querySelectorAll(".new-product-card, .features-bottom-bar, .section-header-flex, .product-category-tabs");
    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [activeTab, dbProducts]);

  const categories = [
    { id: "all", label: "TẤT CẢ" },
    { id: "cuacuon", label: "CỬA CUỐN" },
    { id: "phukien", label: "PHỤ KIỆN CỬA" },
    { id: "cuakeo", label: "CỬA KÉO" },
    { id: "cuatudong", label: "CỔNG & CỬA" },
  ];

  // Chọn ngẫu nhiên 6 sản phẩm cho tab "TẤT CẢ" (giữ ổn định cho đến khi dữ liệu DB thay đổi)
  const randomSixProducts = useMemo(() => {
    const validProducts = dbProducts.filter(
      (p) => p.code !== "BD-900" && !/BD-900/i.test(p.code || "")
    );
    const shuffled = [...validProducts];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, 6);
  }, [dbProducts]);

  // Tab "TẤT CẢ": chỉ hiện 6 sản phẩm bất kỳ; các tab danh mục: hiện tất cả sản phẩm thuộc danh mục đó
  const filteredProducts = useMemo(() => {
    const sourceList =
      activeTab === "all"
        ? randomSixProducts
        : dbProducts.filter(
            (p) =>
              p.code !== "BD-900" &&
              !/BD-900/i.test(p.code || "") &&
              p.category === activeTab
          );

    return sourceList.map((item, idx) => ({
      _id: item._id,
      id: item._id || `db-${idx}`,
      code: item.code || "",
      price: item.price || "",
      category: item.category,
      categoryName: item.categoryName,
      subCategory: item.subCategory,
      image: item.image || "https://bossdoordanang.com.vn/wp-content/uploads/2024/11/cua-cuon-bossdoor-eco-bec-5810-bossdoordanang.jpg",
      title: item.title,
      description: item.description || "Sản phẩm chính hãng chất lượng cao",
      details: item.details || item.description,
      specs: item.specs || ["Chính hãng 100%", "Bảo hành dài hạn"],
      icon: <Home size={24} />,
      badge: item.badge || "MỚI",
      isNew: true
    }));
  }, [activeTab, dbProducts, randomSixProducts]);

  // 3D Parallax Tilt Handler
  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -7;
    const rotateY = ((x - centerX) / centerX) * 7;

    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-8px) scale(1.02)`;
  };

  const handleMouseLeave = (e) => {
    const card = e.currentTarget;
    card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)`;
  };

  const handleCardClick = (product) => {
    const { icon, ...serializableProduct } = product;
    const targetSlug = getProductSlug(product);
    navigate(`/san-pham/${targetSlug}`, { state: { product: serializableProduct } });
  };

  return (
    <>
      {/* ================= PRODUCTS ================= */}
      <section ref={sectionRef} className="products-section" id="products">
        {/* Leaf photo decorations */}
        <img src="/leaf_left.png" alt="" className="leaf-deco leaf-deco-1" aria-hidden="true" />
        <img src="/leaf_right.png" alt="" className="leaf-deco leaf-deco-2" aria-hidden="true" />
        
        {/* Video thực tế trên mobile - Tách biệt hoàn toàn khỏi Hero, nằm ngay trên phần Danh Sách Sản Phẩm */}
        <div className="mobile-products-video-block">
          <div className="container">
            <div className="mobile-video-card">
              <div className="mobile-video-header">
                <span className="mobile-video-badge">
                  <Play size={12} fill="#d4af37" color="#d4af37" />
                  VIDEO THỰC TẾ CÔNG TRÌNH
                </span>
                <h3 className="mobile-video-title">
                  Hệ Thống Cửa Cuốn &amp; Cửa Kéo BOSS
                </h3>
                <p className="mobile-video-desc">
                  Hình ảnh thực tế thi công &amp; vận hành êm ái tại Đà Nẵng
                </p>
              </div>

              <div className="mobile-video-wrapper">
                <video
                  ref={mobileVideoRef}
                  src="/0910.mp4"
                  controls
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  className="mobile-inline-video"
                />

                <button
                  type="button"
                  className={`mobile-video-sound-pill ${!isMuted ? "is-unmuted" : ""}`}
                  onClick={toggleSound}
                  aria-label={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
                >
                  {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  <span>{isMuted ? "Bật âm thanh" : "Đã bật tiếng"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="container">
          <div className="section-header-flex">
            <div className="section-title-left">
              <div className="section-subtitle">
                <span>SẢN PHẨM NỔI BẬT</span>
                <div className="subtitle-line"></div>
              </div>
              <h2>DANH MỤC SẢN PHẨM</h2>
            </div>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="product-category-tabs">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`category-tab-btn ${activeTab === cat.id ? "active" : ""}`}
                onClick={() => setActiveTab(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {filteredProducts.length > 0 ? (
            <div className="new-product-grid" key={activeTab}>
              {filteredProducts.map((product, index) => (
                <div
                  className="new-product-card"
                  key={product.id || index}
                  style={{ "--card-index": index }}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={handleMouseLeave}
                  onClick={() => handleCardClick(product)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleCardClick(product);
                    }
                  }}
                >
                  <div className="new-product-content">
                    {product.icon ? <div className="product-icon-badge">{product.icon}</div> : null}
                    {product.badge && !/hot/i.test(product.badge) ? (
                      <span className="badge-new">{product.badge}</span>
                    ) : product.isNew ? (
                      <span className="badge-new">MỚI</span>
                    ) : null}
                    <h3 dangerouslySetInnerHTML={{ __html: product.title.replace(/\n/g, '<br/>') }}></h3>
                    <div className="title-underline"></div>
                    <p className="product-desc">{getProductCardDescription(product)}</p>
                    <button
                      type="button"
                      className="btn-explore"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCardClick(product);
                      }}
                    >
                      KHÁM PHÁ NGAY <ArrowRight size={14} />
                    </button>
                  </div>
                  <div className="new-product-img">
                    <img src={product.image} alt={product.title.replace(/\n/g, ' ')} loading="lazy" />
                    <div className="img-shimmer"></div>
                    <div className="img-hover-overlay">
                      <Eye size={20} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "32px 16px", color: "#64748b", fontSize: "14px" }}>
              Chưa có sản phẩm nào trong danh mục này.
            </div>
          )}

          <div className="view-all-wrapper">
            <Link
              to={activeTab === "all" ? "/san-pham" : `/san-pham?cat=${activeTab}`}
              className="btn-outline"
            >
              <span>
                {activeTab === "all"
                  ? "XEM TẤT CẢ SẢN PHẨM"
                  : `XEM THÊM CÁC DÒNG ${categories.find((c) => c.id === activeTab)?.label || ""}`}
              </span>
              <ArrowRight size={14} />
            </Link>
          </div>

        </div>
      </section>
    </>
  );
}
