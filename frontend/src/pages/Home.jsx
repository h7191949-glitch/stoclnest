
import TopBar from "../components/layout/TopBar";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import "./Home.css";

import HeroSection from "../components/home/HeroSection";
import BenefitsSection from "../components/home/BenefitsSection";
import CategoriesSection from "../components/home/CategoriesSection";
import HotDealsSection from "../components/home/HotDealsSection";
import SellerBanner from "../components/home/SellerBanner";

function Home() {
  return (
    <div className="home-page">
      <TopBar />
      <Navbar />

      <main>
        <HeroSection />
        <BenefitsSection />
        <CategoriesSection />
        <HotDealsSection />
        <SellerBanner />
      </main>

      <Footer />
    </div>
  );
}

export default Home;
