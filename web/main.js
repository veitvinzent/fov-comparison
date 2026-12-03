import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import * as camera from './modules/camera.js';
import * as render from './modules/render.js';

const viewer = new Viewer({
    container: document.querySelector('#viewer'),
    panorama: 'img/roter-schirm.webp',
    description: document.querySelector('#description').innerHTML,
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
    plugins: [ MarkersPlugin ]
});
viewer.addEventListener('position-updated', updateMarkerPositions);
viewer.addEventListener('hide-panel', cameraEditorClosed);

function updateMarkerPositions() {
    markersPlugin.getMarkers().forEach(marker => {
        const fov = camera.calculateFov(camera.sensors[marker.data.sensorName], marker.data.focalLength);
        markersPlugin.updateMarker({
            id: marker.id,
            polygon: render.createCameraPolygon(viewer, fov)
        });
    });
}

const STYLE_CAMERA = { fill: 'rgba(255, 0, 0, 0.1)', stroke: 'red', strokeWidth: '3px' };
const STYLE_CAMERA_SELECTED = { fill: 'rgba(255, 255, 0, 0.1)', stroke: 'yellow', strokeWidth: '3px' };

const markersPlugin = viewer.getPlugin(MarkersPlugin);
let selectedMarker = null;
let nextMarkerZIndex = 0;
markersPlugin.addEventListener('select-marker', ({ marker }) => markerClicked(marker));

function markerClicked(clickedMarker) {

    let previousSelectedMarker = selectedMarker;

    if (clickedMarker === selectedMarker) {
        const sorted = markersPlugin.getMarkers().sort((a, b) => a.config.zIndex - b.config.zIndex);
        const clickedIndex = sorted.findIndex(marker => marker.id === clickedMarker.id);
        selectedMarker = sorted[(clickedIndex + 1) % sorted.length];
    } else {
        selectedMarker = clickedMarker;
    }

    if (selectedMarker !== previousSelectedMarker) {
        if (previousSelectedMarker !== null) {
            markersPlugin.updateMarker({
                id: previousSelectedMarker.id,
                svgStyle: STYLE_CAMERA
            });
        }
        markersPlugin.updateMarker({
            id: selectedMarker.id,
            svgStyle: STYLE_CAMERA_SELECTED
        });
        openCameraEditor(selectedMarker);
    }
}

// todo)) there might be multiple panels in the future, only call this when clicked panel is camera editor
function cameraEditorClosed() {
    if (selectedMarker) {
        markersPlugin.updateMarker({
            id: selectedMarker.id,
            svgStyle: STYLE_CAMERA
        });
        selectedMarker = null;
    }
}

function openCameraEditor(marker) {
    viewer.panel.show({
        id: 'camera-editor',
        width: '350px', // todo)) responsive
        content: document.querySelector('#camera-editor-template').innerHTML
    });

    const sensorNameInput = document.querySelector('#sensor-name');
    sensorNameInput.value = marker.data.sensorName;
    sensorNameInput.addEventListener('input', () => updateCameraWithEditorData(marker));

    const focalLengthInput = document.querySelector('#focal-length');
    focalLengthInput.value = marker.data.focalLength;
    focalLengthInput.addEventListener('input', () => updateCameraWithEditorData(marker));
}

function updateCameraWithEditorData(marker) {
    const sensorName = document.querySelector('#sensor-name').value;
    const focalLength = document.querySelector('#focal-length').value;
    const fov = camera.calculateFov(camera.sensors[sensorName], focalLength);

    markersPlugin.updateMarker({
        id: marker.id,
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
    const fov = camera.calculateFov(camera.sensors[data.sensorName], data.focalLength);
    markersPlugin.addMarker({
        id: `camera-${Date.now()}`,
        polygon: render.createCameraPolygon(viewer, fov),
        svgStyle: STYLE_CAMERA,
        config: { zIndex: nextMarkerZIndex++ },
        data: data
    });
}
