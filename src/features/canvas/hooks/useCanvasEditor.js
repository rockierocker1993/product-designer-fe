import { useParams } from "react-router-dom";
import { useState, useRef, useEffect, useCallback } from "react";
import { getInitialConfig } from "../../../api/configApi.js"
import { getProductDetail } from "../../../api/designDataToolsApi.js";
import { setProductColors, setProductName } from "../../../store/productPropertiesSlice.js";
import { useDispatch } from "react-redux";


// const PRODUCT_CONFIG = {
//     threeDConfig: {
//         modelUrl: "http://localhost:8877/api/storage/preview/3d/tshirt.glb",
//         cameraPosition: [0, 0.15, 4.6],
//     },
//     mockupViews: [
//         { position: "FRONT", designMode: "BOUNDARY" },
//         { position: "BACK", designMode: "BOUNDARY" },
//         { position: "SLEEVE", designMode: "BOUNDARY" },
//     ].map(({ position, designMode }) => ({
//         position,
//         designMode,
//         mockupUrl: "http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
//         mockupUrlThumbnail: "http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
//         width: 500,
//         height: 600,
//         mockupBackgroundColor: "#f5f5f5",
//         mockupBackgroundPadding: 100,
//         outsideOpacity: 0.05,
//         boundary: {
//             left: 170,
//             top: 150,
//             width: 250,
//             height: 450,
//         },
//     })),
// };

export const useCanvasEditor = () => {
    const { productId } = useParams();

    const [activeView, setActiveView] = useState(null);
    const [initialConfig, setInitialConfig] = useState({});
    const [productDetail, setProductDetail] = useState(null);

    const canvasWorkspaceRef = useRef(null);
    const canvasesRef = useRef(new Map());

    const dispatch = useDispatch();

    useInitialConfig(setInitialConfig);
    useProductDetail(productId, setProductDetail, setActiveView, dispatch);

    const handleCanvasChange = useCallback((position, canvas, previousCanvas) => {
        if (canvas) {
            canvasesRef.current.set(position, canvas);
        } else if (canvasesRef.current.get(position) === previousCanvas) {
            canvasesRef.current.delete(position);
        }
    }, []);

    return { activeView, setActiveView, canvasWorkspaceRef, initialConfig, productDetail, canvasesRef, handleCanvasChange };
};

function useInitialConfig(setInitialConfig) {
    useEffect(() => {
        let cancelled = false;
        getInitialConfig()
            .then((config) => { if (!cancelled) setInitialConfig(config); })
            .catch(console.error);
        return () => { cancelled = true; };
    }, [setInitialConfig]);
}

function useProductDetail(productId, setProductDetail, setActiveView, dispatch) {
    useEffect(() => {
        let cancelled = false;
        getProductDetail(productId)
            .then((detail) => {
                if (!cancelled) {
                    const productDetail = {
                        threeDConfig: {
                            modelUrl: "http://localhost:8877/api/storage/preview/3d/tshirt.glb",
                            cameraPosition: [0, 0.15, 4.6],
                        },
                        mockupViews: detail.toJSON().configs,
                    };
                    setProductDetail(productDetail);
                    if (productDetail.mockupViews.length > 0) {
                        setActiveView(productDetail.mockupViews[0].position);
                    }
                    dispatch(setProductColors(detail.colors));
                    dispatch(setProductName(detail.name));
                }
            })
            .catch(console.error);
        return () => { cancelled = true; };
    }, [productId, setProductDetail, setActiveView, dispatch]);
}