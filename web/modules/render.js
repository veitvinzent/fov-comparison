export function calculateFov(sensor, focalLength) {
    return {
        horizontal: 2 * Math.atan(sensor.width / (2 * focalLength)) * 180 / Math.PI,
        vertical: 2 * Math.atan(sensor.height / (2 * focalLength)) * 180 / Math.PI
    };
}

// Extent of a camera's frame rectangle around the screen center, in pixels
export function frameExtent(viewer, fov) {
  const rad = (d) => (d * Math.PI) / 180;
  const { height } = viewer.getSize();

  // Brennweite in Pixeln aus dem aktuellen vertikalen FOV (Grad)
  const f = (height / 2) / Math.tan(rad(viewer.state.vFov) / 2);
  return {
    dx: f * Math.tan(rad(fov.horizontal / 2)),
    dy: f * Math.tan(rad(fov.vertical / 2)),
  };
}

export function createCameraPolygon(viewer, fov) {
  const { width, height } = viewer.getSize();
  const { dx, dy } = frameExtent(viewer, fov);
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

// All camera frames are rectangles centered on the screen (see frameExtent),
// so a click hits a camera when its screen offset from the center is within
// the frame extent.
export function isPointInCameraFov(viewer, { viewerX, viewerY }, fov) {
  const { width, height } = viewer.getSize();
  const { dx, dy } = frameExtent(viewer, fov);
  return Math.abs(viewerX - width / 2) <= dx && Math.abs(viewerY - height / 2) <= dy;
}
