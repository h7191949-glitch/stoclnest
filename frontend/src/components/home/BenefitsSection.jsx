
import { Truck, ShieldCheck, Recycle, Handshake } from "lucide-react";
import "./BenefitsSection.css";

const benefits = [
  { icon: Truck, title: "Fast Delivery", text: "Across Karachi" },
  { icon: ShieldCheck, title: "Trusted Platform", text: "Buy & Sell Safely" },
  { icon: Recycle, title: "Reduce Food Waste", text: "For a Greener Pakistan" },
  { icon: Handshake, title: "Support Local Business", text: "Grow Together" }
];

function BenefitsSection() {
  return (
    <section className="benefits-section">
      <div className="benefits-grid">
        {benefits.map((item) => {
          const Icon = item.icon;
          return (
            <div className="benefit-card" key={item.title}>
              <div className="benefit-icon"><Icon size={25} strokeWidth={2.5} /></div>
              <div><h3>{item.title}</h3><p>{item.text}</p></div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default BenefitsSection;
