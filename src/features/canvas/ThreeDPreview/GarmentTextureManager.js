import * as THREE from "three";

export class GarmentTextureManager {
  constructor() {
    this.texture = null;
  }

  createTexture() {
    if (this.texture) return this.texture;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.flipY = false;
    this.texture.anisotropy = 4;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    return this.texture;
  }

  updateFromFabric(fabricCanvas, boundary) {
    if (
      !fabricCanvas ||
      !boundary ||
      !Number.isFinite(boundary.left) ||
      !Number.isFinite(boundary.top) ||
      boundary.width <= 0 ||
      boundary.height <= 0 ||
      fabricCanvas.width <= 0 ||
      fabricCanvas.height <= 0
    ) {
      return false;
    }

    const source = this.texture?.image ?? document.createElement("canvas");
    source.width = 1024;
    source.height = 1024;
    const context = source.getContext("2d");
    if (!context) return false;
    context.clearRect(0, 0, source.width, source.height);
    context.fillStyle = "#f7f7f5";
    context.fillRect(0, 0, source.width, source.height);

    try {
      const exportScale = 1024 / Math.max(boundary.width, boundary.height);
      const exportCanvas = fabricCanvas.toCanvasElement({
        format: "png",
        quality: 1,
        multiplier: exportScale,
        left: boundary.left,
        top: boundary.top,
        width: boundary.width,
        height: boundary.height,
      });
      if (
        !exportCanvas ||
        exportCanvas.width <= 0 ||
        exportCanvas.height <= 0
      ) {
        return false;
      }
      const targetWidth = boundary.width * exportScale;
      const targetHeight = boundary.height * exportScale;
      const targetLeft = (source.width - targetWidth) / 2;
      const targetTop = (source.height - targetHeight) / 2;
      context.drawImage(
        exportCanvas,
        targetLeft,
        targetTop,
        targetWidth,
        targetHeight,
      );
      if (!this.texture) this.createTexture();
      this.texture.image = source;
      this.texture.needsUpdate = true;
      return true;
    } catch (error) {
      console.error("Unable to generate 3D garment texture:", error);
      return false;
    }
  }

  dispose() {
    this.texture?.dispose();
    this.texture = null;
  }
}
