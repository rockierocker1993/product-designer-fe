export function isBold(boldWeight, typography){
    const isBold = boldWeight && String(typography.fontWeight) === String(boldWeight.value);
    return isBold;
}

export function getBoldAndNormalWeights(metadata) {
    const boldWeight = metadata.fontWeightList.find((weight) =>
		[weight.key, weight.value, weight.label].some((value) => ["bold", "700"].includes(String(value).toLowerCase()))
	);
    const normalWeight = metadata.fontWeightList.find((weight) =>
        weight !== boldWeight && [weight.key, weight.value, weight.label].some((value) => ["normal", "regular", "400"].includes(String(value).toLowerCase()))
    ) ?? metadata.fontWeightList.find((weight) => weight !== boldWeight);
    return { boldWeight, normalWeight };
}