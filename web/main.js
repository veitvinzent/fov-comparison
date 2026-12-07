import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import * as arsenal from './modules/arsenal.js';
import * as render from './modules/render.js';

const viewer = new Viewer({
    container: document.querySelector('#viewer'),
    panorama: 'img/roter-schirm.webp',
    description: document.querySelector('#description').innerHTML,
    defaultYaw: '115deg',
    navbar: [
        'zoom',
        'move',
        {
            id: 'add-camera',
            content: 'Add camera 🎥',
            title: 'Add camera',
            onClick: addCamera
        },
        'fullscreen',
        'description'
    ],
    // clickEventOnMarker: without it, the plugin swallows the viewer's click event when a marker is clicked
    plugins: [[MarkersPlugin, { clickEventOnMarker: true }]]
});
viewer.addEventListener('position-updated', updateMarkerPositions);
viewer.addEventListener('show-panel', ({ panelId }) => {
    if (panelId !== PANEL_CAMERA_EDITOR && selectedCamera) {
        deselectCamera(selectedCamera);
    }
});
viewer.addEventListener('hide-panel', ({ panelId }) => {
    if (panelId === PANEL_CAMERA_EDITOR && selectedCamera) {
        deselectCamera(selectedCamera);
    }
});

function updateMarkerPositions() {
    markersPlugin.getMarkers().forEach(marker => {
        const fov = render.calculateFov(arsenal.sensors[marker.data.sensorName], marker.data.focalLength);
        markersPlugin.updateMarker({
            id: marker.id,
            polygon: render.createCameraPolygon(viewer, fov)
        });
    });
}

const PANEL_CAMERA_EDITOR = 'camera-editor';
const STYLE_CAMERA = { fill: 'rgba(255, 0, 0, 0.1)', stroke: 'red', strokeWidth: '3px' };
const STYLE_CAMERA_SELECTED = { fill: 'rgba(255, 255, 0, 0.1)', stroke: 'yellow', strokeWidth: '3px' };

const markersPlugin = viewer.getPlugin(MarkersPlugin);
let selectedCamera = null;
let nextMarkerZIndex = 0;
viewer.addEventListener('click', ({ data }) => sphereClicked(data));
addCamera();

function sphereClicked(clickData) {
    const hitCameras = markersPlugin.getMarkers()
        .filter(marker => marker.id.startsWith('camera-'))
        .filter(marker => {
            const fov = render.calculateFov(arsenal.sensors[marker.data.sensorName], marker.data.focalLength);
            return render.isPointInCameraFov(viewer, clickData, fov);
        })
        .sort((a, b) => b.config.zIndex - a.config.zIndex); // topmost first

    if (hitCameras.length === 0) {
        return;
    }

    // cycle through the cameras under the clicked position, starting from the selected one
    const currentIndex = hitCameras.findIndex(marker => marker === selectedCamera);
    const nextCamera = currentIndex === -1
        ? hitCameras[0]
        : hitCameras[(currentIndex + 1) % hitCameras.length];

    selectCamera(nextCamera);
}

function selectCamera(camera) {
    if (camera === selectedCamera) {
        return;
    }

    if (selectedCamera) {
        deselectCamera(selectedCamera);
    }

    selectedCamera = camera;
    markersPlugin.updateMarker({
        id: selectedCamera.id,
        svgStyle: STYLE_CAMERA_SELECTED
    });
    openCameraEditor(selectedCamera);
}

function deselectCamera(camera) {
    markersPlugin.updateMarker({
        id: camera.id,
        svgStyle: STYLE_CAMERA
    });
    selectedCamera = null;
}

function openCameraEditor(camera) {
    viewer.panel.show({
        id: PANEL_CAMERA_EDITOR,
        width: '350px', // todo)) responsive
        content: document.querySelector('#camera-editor-template').innerHTML
    });

    const sensorNameInput = document.querySelector('#sensor-name');
    sensorNameInput.value = camera.data.sensorName;
    sensorNameInput.addEventListener('input', () => updateCameraWithEditorData(camera));

    const focalLengthInput = document.querySelector('#focal-length');
    focalLengthInput.value = camera.data.focalLength;
    focalLengthInput.addEventListener('input', () => updateCameraWithEditorData(camera));
}

function updateCameraWithEditorData(camera) {
    const sensorName = document.querySelector('#sensor-name').value;
    const focalLength = document.querySelector('#focal-length').value;
    const fov = render.calculateFov(arsenal.sensors[sensorName], focalLength);

    markersPlugin.updateMarker({
        id: camera.id,
        polygon: render.createCameraPolygon(viewer, fov),
        data: {
            sensorName: sensorName,
            focalLength: focalLength
        }
    });
}

function addCamera() {
    const data = {
        sensorName: 'full_frame',
        focalLength: 50
    };
    const fov = render.calculateFov(arsenal.sensors[data.sensorName], data.focalLength);
    markersPlugin.addMarker({
        id: `camera-${Date.now()}`,
        polygon: render.createCameraPolygon(viewer, fov),
        svgStyle: STYLE_CAMERA,
        config: { zIndex: nextMarkerZIndex++ },
        data: data
    });
}
