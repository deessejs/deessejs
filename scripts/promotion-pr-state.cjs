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

function getStaleSnapshotPrAction({ authorType, isDraft }) {
	if (authorType !== "Bot") return "leave-human-pr"
	return isDraft ? "already-draft" : "return-to-draft"
}

module.exports = {
	getComparedStagingSha,
	getPromotionPrAction,
	getStaleSnapshotPrAction,
	isPromotionSnapshotCurrent,
}
