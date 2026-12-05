export function calculateFov(sensor, focalLength) {
    return {
        horizontal: 2 * Math.atan(sensor.width / (2 * focalLength)) * 180 / Math.PI,
        vertical: 2 * Math.atan(sensor.height / (2 * focalLength)) * 180 / Math.PI
    };
}

export function createCameraPolygon(viewer, fov) {
  const rad = (d) => (d * Math.PI) / 180;
  const { width, height } = viewer.getSize();

  // Brennweite in Pixeln aus dem aktuellen vertikalen FOV (Grad)
  const f = (height / 2) / Math.tan(rad(viewer.state.vFov) / 2);
  const dx = f * Math.tan(rad(fov.horizontal / 2));
  const dy = f * Math.tan(rad(fov.vertical / 2));
  const cx = width / 2;
  const cy = height / 2;

  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const { yaw, pitch } = viewer.dataHelper.viewerCoordsToSphericalCoords({
      x: cx + sx * dx,
      y: cy + sy * dy,
    });
    return [yaw, pitch]; // Radiant
  });
}

// Ray casting in yaw/pitch space. Yaws are unwrapped sequentially (like PSV's
// getPolygonCoherentPoints), so rings crossing the 180° meridian stay coherent.
export function isPointInPolygon({ yaw, pitch }, polygon) {
  const points = [];
  let offset = 0;
  for (let i = 0; i < polygon.length; i++) {
    if (i > 0) {
      if (polygon[i - 1][0] - polygon[i][0] > Math.PI) offset += 1;
      if (polygon[i - 1][0] - polygon[i][0] < -Math.PI) offset -= 1;
    }
    points.push([polygon[i][0] + offset * 2 * Math.PI, polygon[i][1]]);
  }

  const centerYaw = points.reduce((sum, [vertexYaw]) => sum + vertexYaw, 0) / points.length;
  const pointYaw = yaw + Math.round((centerYaw - yaw) / (2 * Math.PI)) * 2 * Math.PI;

  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [vertexYaw, vertexPitch] = points[i];
    const [previousYaw, previousPitch] = points[j];
    const crosses = (vertexPitch > pitch) !== (previousPitch > pitch)
      && pointYaw < (previousYaw - vertexYaw) * (pitch - vertexPitch) / (previousPitch - vertexPitch) + vertexYaw;
    if (crosses) {
      inside = !inside;
    }
  }
  return inside;
}
