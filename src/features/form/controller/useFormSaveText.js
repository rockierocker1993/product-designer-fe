import { useEffect, useRef, useId, useState } from "react";
import { getCategory } from "../../../api/categoryApi";

export function useFormSaveText({ onSave }) {
    const dialogRef = useRef(null);
    const id = useId();
    const [name, setName] = useState("");
    const [thumbnail, setThumbnail] = useState(null);
    const [category, setCategory] = useState("");
    const [categories, setCategories] = useState([]);
    const [categoryState, setCategoryState] = useState("loading");
    const [categoryError, setCategoryError] = useState("");
    const [fileError, setFileError] = useState("");
    const [attempt, setAttempt] = useState(0);

    useDialog(dialogRef);
    useCategory(attempt, setCategoryState, setCategories);


    const handleSubmit = (event) => {
        event.preventDefault();
        if (!name.trim()) {
            event.currentTarget.elements.name.setCustomValidity("Please enter a name.");
            event.currentTarget.elements.name.reportValidity();
            return;
        }
        if (!thumbnail) {
            setFileError("Please upload a thumbnail.");
            return;
        }
        if (!category) {
            setCategoryError("Please select a category.");
            return;
        }
        onSave({ urlThumbnail: thumbnail, name: name.trim(), category });
    };
    return {
        dialogRef,
        id,
        name,
        setName,
        category,
        setCategory,
        categories,
        categoryState,
        categoryError,
        setCategoryError,
        fileError,
        setAttempt,
        setThumbnail,
        handleSubmit
    };
}

function useDialog(dialogRef) {
    useEffect(() => {
        const dialog = dialogRef.current;
        dialog.showModal();
        return () => {
            if (dialog.open) dialog.close();
        };
    }, [dialogRef]);
}

function useCategory(attempt, setCategoryState, setCategories) {
    useEffect(() => {
        let cancelled = false;
        setCategoryState("loading");
        getCategory("TEXT").then((items) => {
            if (!Array.isArray(items) || items.some((item) => typeof item?.category !== "string" || !item.category.trim())) {
                throw new Error("Invalid text category list.");
            }
            if (!cancelled) {
                setCategories(getCategoryChildren(items).map(category => ({ category })));
                setCategoryState("ready");
            }
        }).catch((error) => {
            if (!cancelled) {
                console.error("Unable to load text categories:", error);
                setCategoryState("error");
            }
        });
        return () => { cancelled = true; };
    }, [attempt, setCategories, setCategoryState]);
}

function getCategoryChildren(items) {
    const children = [];
    for (const item of items) {
        if (Array.isArray(item.children)) {
            children.push(...item.children);
        }
    }
    return children;
}