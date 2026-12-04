import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import * as arsenal from './modules/arsenal.js';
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
markersPlugin.addEventListener('select-marker', ({ marker }) => markerClicked(marker));

function markerClicked(clickedMarker) {

    let previousSelectedCamera = selectedCamera;

    if (clickedMarker === selectedCamera) {
        const sorted = markersPlugin.getMarkers().sort((a, b) => a.config.zIndex - b.config.zIndex);
        const clickedIndex = sorted.findIndex(marker => marker.id === clickedMarker.id);
        selectedCamera = sorted[(clickedIndex + 1) % sorted.length];
    } else {
        selectedCamera = clickedMarker;
    }

    if (selectedCamera !== previousSelectedCamera) {
        if (previousSelectedCamera !== null) {
            markersPlugin.updateMarker({
                id: previousSelectedCamera.id,
                svgStyle: STYLE_CAMERA
            });
        }
        markersPlugin.updateMarker({
            id: selectedCamera.id,
            svgStyle: STYLE_CAMERA_SELECTED
        });
        openCameraEditor(selectedCamera);
    }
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
