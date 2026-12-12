import { useEffect, useId, useState } from "react";
import { useSelector } from "react-redux";

const PREVIEW_COLORS = [
  { name: "White", value: "#FFFFFF" },
  { name: "Black", value: "#252A28" },
  { name: "Gray", value: "#A7ADA9" },
  { name: "Navy", value: "#263B59" },
  { name: "Blue", value: "#527CA4" },
  { name: "Green", value: "#527A65" },
  { name: "Red", value: "#B5524D" },
  { name: "Terracotta", value: "#C66B48" },
  { name: "Gold", value: "#C7A66A" },
  { name: "Ivory", value: "#F5F1E8" },
];


export const useProductProperties = () => {
  const [selectedColor, setSelectedColor] = useState(null);
  const colorGroupName = useId();
  const productProperties = useSelector((state) => state.productProperties);
  return { selectedColor, setSelectedColor, colorGroupName, productProperties };
};
