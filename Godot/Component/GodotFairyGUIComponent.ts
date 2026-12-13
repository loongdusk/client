import { Node, Engine } from 'godot';
import "../UI/fgui-globals";
import { App } from '../../App/App';

export class GodotFairyGUIComponent extends Node {
    _ready(): void {
    }

    _exitTree(): void {
    }

    OnBeforeSceneLoad(): void {
    }

    OnAfterSceneLaunch(): void {
        const sceneTree = Engine.getMainLoop() as any;
        if (sceneTree) {
            GRoot.create(sceneTree);
        }

        App.inst?.windowsManager?.OnAfterSceneLaunch();
    }
}
