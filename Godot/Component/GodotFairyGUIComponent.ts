import { Node, Engine, GRoot } from 'godot';
import { App } from '../../App/App';

export class GodotFairyGUIComponent extends Node {
    _ready(): void {
    }

    _exitTree(): void {
    }

    OnBeforeSceneLoad(): void {
    }

    OnAfterSceneLaunch(): void {
        const sceneTree = Engine.get_main_loop() as any;
        if (sceneTree) {
            GRoot.create(sceneTree);
        }

        App.inst?.windowsManager?.OnAfterSceneLaunch();
    }
}
