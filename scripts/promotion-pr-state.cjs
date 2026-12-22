function getComparedStagingSha(body) {
	const match = /Compared staging ([0-9a-f]{40}) \(/i.exec(body ?? "")
	return match?.[1] ?? null
}

function getPromotionPrAction({
	isDraft,
	authorType,
	previousStagingSha,
	currentStagingSha,
	currentPullRequestHeadSha,
}) {
	if (authorType !== "Bot") return "leave-human-pr"
	if (
		!isDraft &&
		((previousStagingSha !== null &&
			previousStagingSha !== currentStagingSha) ||
			currentPullRequestHeadSha !== currentStagingSha)
	) {
		return "return-to-draft"
	}
	return "update-summary"
}

function isPromotionSnapshotCurrent({
	expectedMainSha,
	expectedStagingSha,
	currentMainSha,
	currentStagingSha,
}) {
	return (
		expectedMainSha === currentMainSha &&
		expectedStagingSha === currentStagingSha
	)
}

module.exports = {
	getComparedStagingSha,
	getPromotionPrAction,
	isPromotionSnapshotCurrent,
}
