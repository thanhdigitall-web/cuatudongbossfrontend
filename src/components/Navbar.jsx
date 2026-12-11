import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { 
  Menu, X, ChevronDown, PhoneCall, ArrowRight, ShieldCheck, ChevronRight, 
  DoorClosed, Cpu, Sliders, Zap, Sparkles, User, LogOut, Shield 
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { DEFAULT_PRICE_QUOTES } from "../data/defaultPriceQuotes";
import { DEFAULT_SERVICES } from "../data/defaultServices";
import { getServiceSlug, getProductSlug } from "../utils/slug";
import { formatProductPrice } from "../utils/priceFormatter";

export const FLYOUT_PRODUCT_NAV_DATA = [
  {
    categoryKey: "cuacuon",
    title: "Cửa Cuốn",
    subtitle: "Công nghệ Đức, Úc & Đài Loan",
    badgeCount: "4 dòng",
    icon: <DoorClosed size={18} />,
    items: [
      {
        name: "Cửa cuốn khe thoáng Đức",
        tag: "",
        desc: "Cách âm, thoáng khí, hợp kim nhôm 6063",
        to: `/san-pham?cat=cuacuon&search=${encodeURIComponent("Khe thoáng Đức")}`
      },
      {
        name: "Cửa cuốn Đài Loan",
        tag: "",
        desc: "Chi phí tối ưu, tôn mạ màu bền đẹp",
        to: `/san-pham?cat=cuacuon&search=${encodeURIComponent("Đài Loan")}`
      },
      {
        name: "Cửa cuốn tấm liền Úc",
        tag: "",
        desc: "Vận hành êm ái, thép mạ màu bền bỉ",
        to: `/san-pham?cat=cuacuon&search=${encodeURIComponent("Tấm liền Úc")}`
      },
      {
        name: "Cửa cuốn song ngang - mắc võng",
        tag: "",
        desc: "Thông thoáng tối đa cho TTTM, Showroom",
        to: `/san-pham?cat=cuacuon&search=${encodeURIComponent("Song ngang")}`
      }
    ]
  },
  {
    categoryKey: "phukien",
    title: "Phụ Kiện Cửa Cuốn",
    subtitle: "Sản phẩm trong hệ thống",
    badgeCount: "0 linh kiện",
    icon: <Cpu size={18} />,
    items: []
  },
  {
    categoryKey: "cuakeo",
    title: "Cửa Kéo",
    subtitle: "Sản phẩm trong hệ thống",
    badgeCount: "0 mẫu",
    icon: <Sliders size={18} />,
    items: []
  },
  {
    categoryKey: "cuatudong",
    title: "Cổng & Cửa Tự Động",
    subtitle: "Sản phẩm trong hệ thống",
    badgeCount: "0 giải pháp",
    icon: <Zap size={18} />,
    items: []
  }
];

export const MOBILE_PRICING_MENU_ITEMS = [
  { name: "Cửa cuốn Bossdoor", to: "/bang-gia/cua-cuon-bossdoor", query: "Bossdoor" },
  { name: "Cửa cuốn Austdoor", to: "/bang-gia/cua-cuon-austdoor", query: "Austdoor" },
  { name: "Cửa cuốn Doortech", to: "/bang-gia/cua-cuon-doortech", query: "Doortech" },
  { name: "Cửa cuốn Onedoor", to: "/bang-gia/cua-cuon-onedoor", query: "Onedoor" },
  { name: "Cửa cuốn Titadoor", to: "/bang-gia/cua-cuon-titadoor", query: "Titadoor" },
  { name: "Cửa cuốn Mitadoor", to: "/bang-gia/cua-cuon-mitadoor", query: "Mitadoor" },
  { name: "Cửa cuốn S68", to: "/bang-gia/cua-cuon-s68", query: "S68" },
  { name: "Cửa cuốn Đài Loan", to: "/bang-gia/cua-cuon-dai-loan", query: "Đài Loan" },
  { name: "Cửa cuốn Đức", to: "/bang-gia/cua-cuon-duc", query: "Đức" },
  { name: "Cửa cuốn Úc", to: "/bang-gia/cua-cuon-uc", query: "Úc" },
];

export const MOBILE_SERVICES_MENU_ITEMS = [
  { name: "Sửa chữa cửa cuốn 24/24", to: "/dich-vu" },
  { name: "Lắp đặt cửa cuốn mới", to: "/dich-vu" },
  { name: "Lắp đặt cửa kéo công nghệ Đức", to: "/dich-vu" },
  { name: "Lắp đặt cửa kéo Đài Loan", to: "/dich-vu" },
  { name: "Sửa chữa & bảo trì cửa kéo", to: "/dich-vu" },
  { name: "Thay mô tơ & bình lưu điện UPS", to: "/dich-vu" },
  { name: "Làm thêm remote & đổi mã khóa", to: "/dich-vu" },
  { name: "Lắp đặt cổng tự động thông minh", to: "/dich-vu" },
];

export default function Navbar() {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, opacity: 0 });
  const [megaOpen, setMegaOpen] = useState(false);
  const [hoveredCatKey, setHoveredCatKey] = useState(null);
  const [mobileProdExpanded, setMobileProdExpanded] = useState(false);
  const [mobileExpandedCatKey, setMobileExpandedCatKey] = useState(null);
  const [mobilePricingExpanded, setMobilePricingExpanded] = useState(false);
  const [mobileServicesExpanded, setMobileServicesExpanded] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const navRef = useRef(null);
  const hoverTimeoutRef = useRef(null);
  const pricingTimeoutRef = useRef(null);
  const servicesTimeoutRef = useRef(null);
  const [dbProducts, setDbProducts] = useState(() => {
    try {
      const cached = localStorage.getItem("boss_cached_products");
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });

  // DANH SÁCH BẢNG GIÁ ĐỒNG BỘ 100% VỚI ADMIN
  const [navPriceQuotes, setNavPriceQuotes] = useState(() => {
    try {
      const local = localStorage.getItem("boss_admin_price_quotes");
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_PRICE_QUOTES;
  });

  // DANH SÁCH DỊCH VỤ ĐỒNG BỘ 100% VỚI ADMIN (GIỐNG HỆT BẢNG GIÁ)
  const [navServices, setNavServices] = useState(() => {
    try {
      const local = localStorage.getItem("boss_admin_services");
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_SERVICES;
  });

  const fetchPriceQuotesForNav = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      if (apiUrl) {
        const res = await fetch(`${apiUrl}/api/price-quotes`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setNavPriceQuotes(json.data);
          try {
            localStorage.setItem("boss_admin_price_quotes", JSON.stringify(json.data));
          } catch (e) {}
          return;
        }
      }
      const local = localStorage.getItem("boss_admin_price_quotes");
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNavPriceQuotes(parsed);
        }
      }
    } catch (e) {
      console.log("Navbar price quotes fetch error:", e);
    }
  };

  const fetchServicesForNav = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      if (apiUrl) {
        const res = await fetch(`${apiUrl}/api/services`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setNavServices(json.data);
          try {
            localStorage.setItem("boss_admin_services", JSON.stringify(json.data));
          } catch (e) {}
          return;
        }
      }
      const local = localStorage.getItem("boss_admin_services");
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNavServices(parsed);
          return;
        }
      }
    } catch (e) {
      console.log("Navbar services fetch error:", e);
    }
  };

  const fetchProductsForNav = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      if (apiUrl) {
        const res = await fetch(`${apiUrl}/api/products`, { cache: "no-store" });
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setDbProducts(json.data);
          try {
            localStorage.setItem("boss_cached_products", JSON.stringify(json.data));
          } catch (e) {}
        }
      }
    } catch (e) {
      console.log("Navbar products fetch error:", e);
    }
  };

  useEffect(() => {
    fetchProductsForNav();
    fetchPriceQuotesForNav();
    fetchServicesForNav();

    const handleProductsUpdated = (e) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setDbProducts(e.detail);
      } else {
        fetchProductsForNav();
      }
    };

    const handlePriceQuotesUpdated = () => {
      fetchPriceQuotesForNav();
    };

    const handleServicesUpdated = (e) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setNavServices(e.detail);
      } else {
        fetchServicesForNav();
      }
    };

    const handleStorageChange = () => {
      handlePriceQuotesUpdated();
      handleServicesUpdated();
    };

    window.addEventListener("boss_products_updated", handleProductsUpdated);
    window.addEventListener("priceQuotesUpdated", handlePriceQuotesUpdated);
    window.addEventListener("boss_services_updated", handleServicesUpdated);
    window.addEventListener("servicesUpdated", handleServicesUpdated);
    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("boss_products_updated", handleProductsUpdated);
      window.removeEventListener("priceQuotesUpdated", handlePriceQuotesUpdated);
      window.removeEventListener("boss_services_updated", handleServicesUpdated);
      window.removeEventListener("servicesUpdated", handleServicesUpdated);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Kết hợp 4 dòng Cửa Cuốn bắt buộc + dữ liệu sản phẩm thật từ Database/Admin
  const dynamicNavData = useMemo(() => {
    return FLYOUT_PRODUCT_NAV_DATA.map((cat) => {
      const prodsInCat = (dbProducts || []).filter(
        (p) => p && p.category && p.category.toLowerCase() === cat.categoryKey.toLowerCase()
      );

      let items = [];
      if (cat.categoryKey === "cuacuon") {
        items = [...cat.items];
        const existingNames = new Set(items.map((i) => i.name.trim().toLowerCase()));

        prodsInCat.forEach((p) => {
          const sub = (p.subCategory || "").trim();
          if (!sub) return;
          const subLower = sub.toLowerCase();
          if (!existingNames.has(subLower)) {
            existingNames.add(subLower);
            items.push({
              name: sub,
              tag: (p.badge && !/hot/i.test(p.badge)) ? p.badge : "MỚI",
              desc: p.description
                ? (p.description.length > 55 ? p.description.slice(0, 52) + "..." : p.description)
                : `Dòng sản phẩm ${sub} chính hãng Boss Đà Nẵng`,
              to: `/san-pham?cat=cuacuon&search=${encodeURIComponent(sub)}`
            });
          }
        });
      } else {
        items = prodsInCat.map((p) => {
          const priceLabel = p.price ? formatProductPrice(p.price, p.category) : "";
          const subDesc = p.subCategory || priceLabel || (
            p.description
              ? (p.description.length > 55 ? p.description.slice(0, 52) + "..." : p.description)
              : ""
          );
          return {
            name: p.title || p.code || "Sản phẩm",
            tag: (p.badge && !/hot/i.test(p.badge)) ? p.badge : (p.code || ""),
            desc: subDesc,
            to: `/san-pham/${getProductSlug(p)}`,
            product: p
          };
        });
      }

      const countSuffix =
        cat.categoryKey === "phukien"
          ? "linh kiện"
          : cat.categoryKey === "cuatudong"
          ? "giải pháp"
          : cat.categoryKey === "cuakeo"
          ? "mẫu"
          : "dòng";

      return {
        ...cat,
        subtitle:
          cat.categoryKey === "cuacuon"
            ? cat.subtitle
            : items.length > 0
              ? `${items.length} sản phẩm hiện có`
              : "Chưa có sản phẩm",
        items,
        badgeCount: `${items.length} ${countSuffix}`
      };
    });
  }, [dbProducts]);

  const lastActiveCatRef = useRef(FLYOUT_PRODUCT_NAV_DATA[0]);
  const location = useLocation();

  useEffect(() => {
    if (dynamicNavData && dynamicNavData.length > 0) {
      const currentCatKey = lastActiveCatRef.current?.categoryKey || dynamicNavData[0].categoryKey;
      const updated = dynamicNavData.find((c) => c.categoryKey === currentCatKey) || dynamicNavData[0];
      lastActiveCatRef.current = updated;
    }
  }, [dynamicNavData]);

  const { currentUser, logout, isAdmin } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userDropdownRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mega menu & user menu on route changes
  useEffect(() => {
    setMegaOpen(false);
    setPricingOpen(false);
    setServicesOpen(false);
    setMenu(false);
    setUserMenuOpen(false);
    setHoveredCatKey(null);
    setMobileProdExpanded(false);
    setMobileExpandedCatKey(null);
    setMobilePricingExpanded(false);
    setMobileServicesExpanded(false);
  }, [location]);

  // Click outside to close user menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const updatePill = () => {
      if (navRef.current) {
        const activeLink = navRef.current.querySelector("a.nav-link-item.active");
        if (activeLink) {
          const navRect = navRef.current.getBoundingClientRect();
          const linkRect = activeLink.getBoundingClientRect();
          setPillStyle({
            left: `${linkRect.left - navRect.left}px`,
            width: `${linkRect.width}px`,
            opacity: 1,
          });
        } else {
          setPillStyle((prev) => ({ ...prev, opacity: 0 }));
        }
      }
    };

    updatePill();
    window.addEventListener("resize", updatePill);
    const timeout = setTimeout(updatePill, 50);
    return () => {
      window.removeEventListener("resize", updatePill);
      clearTimeout(timeout);
    };
  }, [location.pathname, megaOpen]);

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setMegaOpen(true);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setMegaOpen(false);
      setHoveredCatKey(null);
    }, 220);
  };

  const handlePricingEnter = () => {
    if (pricingTimeoutRef.current) clearTimeout(pricingTimeoutRef.current);
    setPricingOpen(true);
  };

  const handlePricingLeave = () => {
    pricingTimeoutRef.current = setTimeout(() => {
      setPricingOpen(false);
    }, 180);
  };

  const handleServicesEnter = () => {
    if (servicesTimeoutRef.current) clearTimeout(servicesTimeoutRef.current);
    setServicesOpen(true);
  };

  const handleServicesLeave = () => {
    servicesTimeoutRef.current = setTimeout(() => {
      setServicesOpen(false);
    }, 180);
  };



  if (hoveredCatKey) {
    const found = dynamicNavData.find((c) => c.categoryKey === hoveredCatKey);
    if (found) lastActiveCatRef.current = found;
  }
  const activeCatData = hoveredCatKey
    ? (dynamicNavData.find((c) => c.categoryKey === hoveredCatKey) || dynamicNavData[0])
    : (lastActiveCatRef.current || dynamicNavData[0]);

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {menu && (
        <div
          className="mobile-nav-backdrop"
          onClick={() => setMenu(false)}
          aria-hidden="true"
        />
      )}
      <header className={`navbar ${scrolled ? "scrolled" : ""}`}>
        <div className="container nav-inner">

        <Link className="logo" to="/" onClick={() => setMenu(false)}>
          <img src="/logo.png" alt="BOSS Đà Nẵng" className="logo-img" />
          <span className="logo-badge-dot"></span>
        </Link>

        <button
          className="mobile-menu"
          onClick={() => setMenu(!menu)}
          aria-label="Toggle Navigation"
        >
          {menu ? <X size={24} /> : <Menu size={24} />}
        </button>

        <nav className={`nav ${menu ? "open" : ""}`} ref={navRef}>
          {/* Mobile Drawer Top Brand Header */}
          <div className="mobile-drawer-header">
            <Link to="/" onClick={() => setMenu(false)} className="mobile-drawer-logo">
              <img src="/logo.png" alt="BOSS Đà Nẵng" className="mobile-drawer-logo-img" />
            </Link>
            <button 
              type="button" 
              className="mobile-drawer-close-btn" 
              onClick={() => setMenu(false)}
              aria-label="Đóng menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* Smooth Sliding Pill Indicator */}
          <div
            className="nav-sliding-pill"
            style={{
              left: pillStyle.left,
              width: pillStyle.width,
              opacity: pillStyle.opacity,
            }}
          />

          <NavLink 
            to="/" 
            onClick={() => setMenu(false)} 
            end 
            className={({ isActive }) => (isActive ? "nav-link-item active" : "nav-link-item")}
          >
            <span>TRANG CHỦ</span>
          </NavLink>

          <NavLink 
            to="/gioi-thieu" 
            onClick={() => setMenu(false)} 
            className={({ isActive }) => (isActive ? "nav-link-item active" : "nav-link-item")}
          >
            <span>GIỚI THIỆU</span>
          </NavLink>

          {/* SẢN PHẨM WITH ULTRA LUXURY E-COMMERCE FLYOUT DROPDOWN */}
          <div 
            className={`nav-dropdown-wrapper ${megaOpen ? "is-active" : ""}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
          >
            <div className="mobile-nav-prod-trigger-row">
              <NavLink 
                to="/san-pham" 
                onClick={() => {
                  setMenu(false);
                  setMobileProdExpanded(false);
                  setMobileExpandedCatKey(null);
                }} 
                className={({ isActive }) => (isActive ? "nav-link-item active has-dropdown" : "nav-link-item has-dropdown")}
              >
                <span>SẢN PHẨM</span>
                <ChevronDown size={14} className={`nav-arrow desktop-only-arrow ${megaOpen ? "rotate" : ""}`} />
              </NavLink>

              <button 
                type="button"
                className={`mobile-expand-btn ${mobileProdExpanded ? "is-expanded" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMobileProdExpanded((prev) => !prev);
                }}
                aria-label="Mở rộng danh mục sản phẩm"
              >
                <ChevronDown size={17} className={mobileProdExpanded ? "rotate" : ""} />
              </button>
            </div>

            {/* DESKTOP ULTRA LUXURY FLYOUT DROPDOWN MENU */}
            <div className={`flyout-dropdown-menu ${megaOpen ? "show" : ""}`}>
              {/* Top Metallic Gold Accent Bar */}
              <div className="flyout-top-bar"></div>

              <div className={`flyout-container ${hoveredCatKey ? "has-sub" : ""}`} onMouseLeave={() => setHoveredCatKey(null)}>
                
                {/* Left Panel: 4 Categories */}
                <div className="flyout-main-list">
                  <div className="flyout-panel-title">DANH MỤC SẢN PHẨM</div>

                  {dynamicNavData.map((cat) => (
                    <div
                      key={cat.categoryKey}
                      className={`flyout-cat-item ${hoveredCatKey === cat.categoryKey ? "active" : ""}`}
                      onMouseEnter={() => setHoveredCatKey(cat.categoryKey)}
                    >
                      <Link 
                        to={`/san-pham?cat=${cat.categoryKey}`}
                        onClick={() => setMegaOpen(false)}
                        className="flyout-cat-link"
                      >
                        <span className="cat-icon-box">{cat.icon}</span>
                        <div className="cat-info-group">
                          <span className="cat-title-text">{cat.title}</span>
                          <span className="cat-sub-text">{cat.subtitle}</span>
                        </div>
                        <span className="cat-badge-count">{cat.badgeCount}</span>
                        <ChevronRight size={14} className="cat-chevron" />
                      </Link>
                    </div>
                  ))}

                  <div className="flyout-divider"></div>
                  
                  <Link 
                    to="/san-pham" 
                    onClick={() => setMegaOpen(false)}
                    onMouseEnter={() => setHoveredCatKey(null)}
                    className="flyout-all-link"
                  >
                    <div className="flyout-all-inner">
                      <Sparkles size={14} className="sparkle-gold" />
                      <span>Xem toàn bộ Catalog Sản Phẩm</span>
                    </div>
                    <ArrowRight size={14} />
                  </Link>
                </div>

                {/* Right Panel: Active Sub-items (Appears only on hovering a category) */}
                <div className={`flyout-sub-panel ${hoveredCatKey ? "active" : ""}`}>
                  <div className="flyout-sub-inner">
                    <div className="flyout-sub-header">
                      <div className="flyout-sub-title-wrap">
                        <span className="gold-accent-dot"></span>
                        <strong>{activeCatData.title}</strong>
                        <span className="gold-tag-sub">{activeCatData.subtitle}</span>
                      </div>
                    </div>

                    <div className="flyout-sub-grid">
                      {activeCatData.items.length > 0 ? (
                        activeCatData.items.map((sub, sIdx) => (
                          <Link
                            key={sub.product?._id || sIdx}
                            to={sub.to}
                            state={sub.product ? { product: sub.product } : undefined}
                            onClick={() => setMegaOpen(false)}
                            className="flyout-sub-item"
                          >
                            <div className="sub-item-content">
                              <div className="sub-item-header">
                                <span className="sub-item-name">{sub.name}</span>
                                {sub.tag && <span className="sub-item-badge">{sub.tag}</span>}
                              </div>
                              {sub.desc && <span className="sub-item-desc">{sub.desc}</span>}
                            </div>
                            <div className="sub-arrow-box">
                              <ChevronRight size={14} className="sub-arrow-icon" />
                            </div>
                          </Link>
                        ))
                      ) : (
                        <div style={{ gridColumn: "1 / -1", padding: "18px 14px", color: "#94a3b8", fontSize: "13px" }}>
                          Chưa có sản phẩm nào được thêm trong danh mục <strong>{activeCatData.title}</strong>.
                        </div>
                      )}
                    </div>

                    {/* Sleek Bottom CTA Banner Inside Dropdown */}
                    <div className="flyout-sub-footer">
                      <div className="flyout-footer-text">
                        <ShieldCheck size={16} className="shield-icon" />
                        <span>Khảo sát & Báo giá tận nơi trọn gói tại Đà Nẵng</span>
                      </div>
                      <a href="tel:0904678323" className="flyout-call-pill">
                        <span>Hotline 0904 678 323</span>
                      </a>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* MOBILE ACCORDION SUBLIST - GIAO DIỆN CHUẨN DANH MỤC THÔNG MINH */}
            <div className={`mobile-sub-accordion ${mobileProdExpanded ? "show" : ""}`}>
              <div className="mobile-cats-container">
                {dynamicNavData.map((cat) => {
                  const isCatExpanded = mobileExpandedCatKey === cat.categoryKey;
                  return (
                    <div key={cat.categoryKey} className="mobile-flyout-cat-group">
                      <div className={`mobile-flyout-cat-item ${isCatExpanded ? "active" : ""}`}>
                        <Link
                          to={`/san-pham?cat=${cat.categoryKey}`}
                          onClick={() => {
                            setMenu(false);
                            setMobileProdExpanded(false);
                            setMobileExpandedCatKey(null);
                          }}
                          className="mobile-flyout-cat-main-link"
                        >
                          <span className="cat-icon-box">{cat.icon}</span>
                          <span className="cat-title-text">{cat.title}</span>
                        </Link>

                        {cat.items.length > 0 && (
                          <button
                            type="button"
                            className="mobile-cat-expand-btn"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setMobileExpandedCatKey(isCatExpanded ? null : cat.categoryKey);
                            }}
                            aria-label={`Mở rộng danh mục ${cat.title}`}
                          >
                            <ChevronDown 
                              size={16} 
                              className={`cat-chevron ${isCatExpanded ? "rotate-chevron" : ""}`} 
                            />
                          </button>
                        )}
                      </div>

                      {/* Khi bấm vào mũi tên thì trượt mở ra các sản phẩm trong DB */}
                      {isCatExpanded && cat.items.length > 0 && (
                        <div className="mobile-flyout-subitems-box">
                          {cat.items.map((sub, sIdx) => (
                            <Link
                              key={sub.product?._id || sIdx}
                              to={sub.to}
                              state={sub.product ? { product: sub.product } : undefined}
                              onClick={() => {
                                setMenu(false);
                                setMobileProdExpanded(false);
                                setMobileExpandedCatKey(null);
                              }}
                              className="mobile-flyout-sub-link"
                            >
                              <span className="mobile-sub-name">{sub.name}</span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>


          {/* BẢNG GIÁ VỚI DROPDOWN DESKTOP & MOBILE ACCORDION */}
          <div 
            className={`nav-dropdown-wrapper pricing-nav-dropdown ${pricingOpen ? "is-active" : ""}`}
            onMouseEnter={handlePricingEnter}
            onMouseLeave={handlePricingLeave}
          >
            <div className="mobile-nav-prod-trigger-row">
              <NavLink 
                to="/bang-gia" 
                onClick={() => {
                  setMenu(false);
                  setPricingOpen(false);
                  setMobilePricingExpanded(false);
                }} 
                className={({ isActive }) => (isActive ? "nav-link-item active has-dropdown" : "nav-link-item has-dropdown")}
              >
                <span>BẢNG GIÁ</span>
                <ChevronDown size={13} className={`nav-arrow desktop-only-arrow ${pricingOpen ? "rotate" : ""}`} />
              </NavLink>

              <button 
                type="button"
                className={`mobile-expand-btn ${mobilePricingExpanded ? "is-expanded" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMobilePricingExpanded((prev) => !prev);
                }}
                aria-label="Mở rộng danh mục bảng giá"
              >
                <ChevronDown size={17} className={mobilePricingExpanded ? "rotate" : ""} />
              </button>
            </div>

            {/* DESKTOP DROPDOWN CHO BẢNG GIÁ ĐỒNG BỘ 100% VỚI ADMIN */}
            <div className={`desktop-simple-dropdown-menu ${pricingOpen ? "show" : ""}`}>
              <div className="desktop-dropdown-header-title">BÁO GIÁ CÁC DÒNG CỬA</div>
              <div className="desktop-dropdown-list">
                {navPriceQuotes.map((item, idx) => {
                  const title = item.productTitle || item.title || item.name || "Bảng giá";
                  const code = item.productCode || item.code || `quote-${idx}`;
                  return (
                    <Link
                      key={code || idx}
                      to={`/bang-gia/${code}`}
                      onClick={() => {
                        setPricingOpen(false);
                        setMenu(false);
                      }}
                      className="desktop-dropdown-item-link"
                    >
                      <span>{title}</span>
                      <ChevronRight size={13} className="item-arrow" />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Danh sách bảng giá xổ xuống trên điện thoại đồng bộ với Admin */}
            <div className={`mobile-sub-accordion mobile-pricing-accordion ${mobilePricingExpanded ? "show" : ""}`}>
              <div className="mobile-pricing-list">
                {navPriceQuotes.map((item, idx) => {
                  const title = item.productTitle || item.title || item.name || "Bảng giá";
                  const code = item.productCode || item.code || `quote-${idx}`;
                  return (
                    <Link
                      key={code || idx}
                      to={`/bang-gia/${code}`}
                      onClick={() => {
                        setMenu(false);
                        setMobilePricingExpanded(false);
                      }}
                      className="mobile-pricing-item-link"
                    >
                      <span>{title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* DỊCH VỤ VỚI DROPDOWN DESKTOP & MOBILE ACCORDION */}
          <div 
            className={`nav-dropdown-wrapper services-nav-dropdown ${servicesOpen ? "is-active" : ""}`}
            onMouseEnter={handleServicesEnter}
            onMouseLeave={handleServicesLeave}
          >
            <div className="mobile-nav-prod-trigger-row">
              <NavLink 
                to="/dich-vu" 
                onClick={() => {
                  setMenu(false);
                  setServicesOpen(false);
                  setMobileServicesExpanded(false);
                }} 
                className={({ isActive }) => (isActive ? "nav-link-item active has-dropdown" : "nav-link-item has-dropdown")}
              >
                <span>DỊCH VỤ</span>
                <ChevronDown size={13} className={`nav-arrow desktop-only-arrow ${servicesOpen ? "rotate" : ""}`} />
              </NavLink>

              <button 
                type="button"
                className={`mobile-expand-btn ${mobileServicesExpanded ? "is-expanded" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMobileServicesExpanded((prev) => !prev);
                }}
                aria-label="Mở rộng danh mục dịch vụ"
              >
                <ChevronDown size={17} className={mobileServicesExpanded ? "rotate" : ""} />
              </button>
            </div>

            {/* DESKTOP DROPDOWN CHO DỊCH VỤ ĐỒNG BỘ 100% VỚI ADMIN (GIỐNG HỆT BẢNG GIÁ) */}
            <div className={`desktop-simple-dropdown-menu ${servicesOpen ? "show" : ""}`}>
              <div className="desktop-dropdown-header-title">DỊCH VỤ CHUYÊN NGHIỆP</div>
              <div className="desktop-dropdown-list">
                {navServices.map((item, idx) => {
                  const title = item.title || item.name || `Dịch vụ ${idx + 1}`;
                  const slug = getServiceSlug(item);
                  return (
                    <Link
                      key={item._id || item.id || slug || idx}
                      to={`/dich-vu/${slug}`}
                      onClick={() => {
                        setServicesOpen(false);
                        setMenu(false);
                      }}
                      className="desktop-dropdown-item-link"
                    >
                      <span>{title}</span>
                      <ChevronRight size={13} className="item-arrow" />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Danh sách dịch vụ xổ xuống trên điện thoại đồng bộ với Admin */}
            <div className={`mobile-sub-accordion mobile-pricing-accordion ${mobileServicesExpanded ? "show" : ""}`}>
              <div className="mobile-pricing-list">
                {navServices.map((item, idx) => {
                  const title = item.title || item.name || `Dịch vụ ${idx + 1}`;
                  const slug = getServiceSlug(item);
                  return (
                    <Link
                      key={item._id || item.id || slug || idx}
                      to={`/dich-vu/${slug}`}
                      onClick={() => {
                        setMenu(false);
                        setMobileServicesExpanded(false);
                      }}
                      className="mobile-pricing-item-link"
                    >
                      <span>{title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <NavLink 
            to="/cong-trinh" 
            onClick={() => setMenu(false)} 
            className={({ isActive }) => (isActive ? "nav-link-item active" : "nav-link-item")}
          >
            <span>CÔNG TRÌNH</span>
          </NavLink>

          <NavLink 
            to="/tin-tuc" 
            onClick={() => setMenu(false)} 
            className={({ isActive }) => (isActive ? "nav-link-item active" : "nav-link-item")}
          >
            <span>TIN TỨC</span>
          </NavLink>

          <NavLink 
            to="/lien-he" 
            onClick={() => setMenu(false)} 
            className={({ isActive }) => (isActive ? "nav-link-item active" : "nav-link-item")}
          >
            <span>LIÊN HỆ</span>
          </NavLink>

          {/* MOBILE USER SECTION */}
          <div className="mobile-nav-auth-wrapper">
            {currentUser ? (
              <div className="mobile-user-card">
                <div className="mobile-user-head">
                  <div className="mobile-user-avatar">
                    {currentUser.fullName ? currentUser.fullName[0].toUpperCase() : "U"}
                  </div>
                  <div className="mobile-user-details">
                    <strong>{currentUser.fullName}</strong>
                    <span>{currentUser.email}</span>
                  </div>
                </div>

                {isAdmin && (
                  <Link 
                    to="/admin" 
                    onClick={() => setMenu(false)} 
                    className="mobile-btn-admin-portal"
                  >
                    <Shield size={16} /> Trang Quản Trị BOSS
                  </Link>
                )}

                <button 
                  type="button" 
                  onClick={() => {
                    setMenu(false);
                    logout();
                  }}
                  className="mobile-btn-logout"
                >
                  <LogOut size={16} /> Đăng Xuất
                </button>
              </div>
            ) : (
              <Link 
                to="/login" 
                onClick={() => setMenu(false)} 
                className="mobile-btn-login"
              >
                <User size={18} /> Đăng Nhập / Đăng Ký
              </Link>
            )}
          </div>

          {/* Bottom spacer to prevent any cutoff on mobile devices */}
          <div className="mobile-drawer-bottom-spacer" aria-hidden="true" />

        </nav>

        {/* RIGHT ACTIONS: HOTLINE & USER AUTH */}
        <div className="nav-right-actions">
          {currentUser ? (
            <div className="nav-user-dropdown-box" ref={userDropdownRef}>
              <button 
                type="button"
                className="nav-user-trigger-btn"
                onClick={() => {
                  if (!userMenuOpen && menu) setMenu(false);
                  setUserMenuOpen(!userMenuOpen);
                }}
                title={currentUser.fullName}
                aria-label={`Tài khoản: ${currentUser.fullName}`}
              >
                <span className="user-initial-badge">
                  {currentUser.fullName ? currentUser.fullName[0].toUpperCase() : "U"}
                </span>
                <span className="user-short-name">
                  {isAdmin && (currentUser.fullName === "Quản Trị Viên" || currentUser.fullName?.toLowerCase().includes("quản trị"))
                    ? "Quản trị"
                    : (currentUser.fullName || "Tài khoản")}
                </span>
                {isAdmin && (
                  <>
                    <span className="admin-chip">ADMIN</span>
                    <span className="admin-status-dot" title="Quản trị viên"></span>
                  </>
                )}
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="nav-user-backdrop"
                    onClick={() => setUserMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="nav-user-floating-menu">
                    <div className="user-floating-header">
                      <div className="user-floating-profile">
                        <span className="user-floating-avatar">
                          {currentUser.fullName ? currentUser.fullName[0].toUpperCase() : "U"}
                        </span>
                        <div className="user-floating-meta">
                          <strong>{currentUser.fullName}</strong>
                          <span>{currentUser.email}</span>
                        </div>
                      </div>
                      <span className={`user-role-badge ${isAdmin ? "admin" : "user"}`}>
                        {isAdmin ? "🛡️ Quản trị viên" : "👤 Thành viên"}
                      </span>
                    </div>

                    <div className="floating-divider"></div>

                    {isAdmin && (
                      <Link 
                        to="/admin" 
                        className="floating-menu-link admin"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Shield size={16} /> Vào Trang Quản Trị
                      </Link>
                    )}

                    <button 
                      type="button"
                      className="floating-menu-link logout"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                    >
                      <LogOut size={16} /> Đăng Xuất
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link to="/login" className="nav-login-pill-btn" title="Đăng nhập tài khoản">
              <User size={16} />
              <span className="login-pill-text">Đăng Nhập</span>
            </Link>
          )}

          <a className="call-btn" href="tel:0904678323">
            <span className="call-btn-pulse"></span>
            <PhoneCall size={17} className="call-icon" />
            <span className="call-number">0904 678 323</span>
          </a>
        </div>

      </div>
    </header>
    </>
  );
}


