export function buildSetGpsResumeState(set, points) {
  const numericDistance = Number(set?.distance_meters);
  const distanceMeters = Number.isFinite(numericDistance) ? numericDistance : 0;
  const validPoints = (Array.isArray(points) ? points : [])
    .filter((point) => Number.isFinite(Number(point?.point_order))
      && Number.isFinite(Number(point?.latitude))
      && Number.isFinite(Number(point?.longitude)))
    .sort((a, b) => Number(a.point_order) - Number(b.point_order));

  if (validPoints.length === 0) {
    return { distanceMeters, nextPointOrder: 0, lastPoint: null };
  }

  const last = validPoints[validPoints.length - 1];
  return {
    distanceMeters,
    nextPointOrder: Number(last.point_order) + 1,
    lastPoint: {
      latitude: Number(last.latitude),
      longitude: Number(last.longitude),
      timestamp: last.recorded_at_ms ?? last.timestamp ?? null,
    },
  };
}
