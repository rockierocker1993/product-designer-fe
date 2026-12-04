import { renderSvgIcon } from "../IconConstant"

export const getImageDimensions = (file) => {
    return new Promise((resolve, reject) => {
        const image = new Image();
        const objectUrl = URL.createObjectURL(file);
        image.onload = () => {
            resolve({
                width: image.naturalWidth,
                height: image.naturalHeight
            });
            URL.revokeObjectURL(objectUrl);
        };

        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("Failed to load image"));
        };

        image.src = objectUrl;
    });
};

export const buildSvgIcon = (svgString, prop) => {
    const svgContent = renderSvgIcon(svgString, prop);
    const svg = new Blob([svgContent], { type: "image/svg+xml" });
    const url = URL.createObjectURL(svg);
    const img = new Image();
    img.src = url;
    return img;
};