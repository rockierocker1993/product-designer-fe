
export const defaultThreeDProductConfig = {
  modelUrl: "http://localhost:8877/api/storage/preview/3d/tshirt.glb",
  garmentColor: "#f7f7f5",
  cameraPosition: [0, 0.15, 4.6],
  frontMeshNames: ["T_Shirt"],
  backMeshNames: [],
  artworkSide: "front",
};

export const createThreeDProductConfig = (overrides = {}) => ({
  ...defaultThreeDProductConfig,
  ...overrides,
});
