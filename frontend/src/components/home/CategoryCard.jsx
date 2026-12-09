
import { Link } from "react-router-dom";
import { ArrowUpRight, Tag } from "lucide-react";
import "./CategoryCard.css";

const categoryIcons = {
  "Fruits & Vegetables": "🍎",
  Groceries: "🛒",
  "Snacks & Beverages": "🥨",
  "Dairy Products": "🥛",
  "Household Essentials": "🧹",
  "Personal Care": "🧴",
  "Bakery Items": "🥐",
  "Special Deals": "🏷️",
};

function CategoryCard({ category }) {
  const isSpecial = category.name === "Special Deals";
  const icon = categoryIcons[category.name];

  return (
    <Link
      className="category-card"
      to={`/shop?category=${encodeURIComponent(category.id)}`}
      aria-label={`Shop ${category.name}`}
    >
      <div className={`category-image${isSpecial ? " special-category-image" : ""}`}>
        {isSpecial ? <Tag aria-hidden="true" size={38} /> : <span aria-hidden="true" className="category-emoji">{icon || <ArrowUpRight size={35} />}</span>}
      </div>
      <h3>{category.name}</h3>
    </Link>
  );
}

export default CategoryCard;
