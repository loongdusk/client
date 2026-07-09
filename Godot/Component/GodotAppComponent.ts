import { Node, Engine } from 'godot';
import { Binder } from '../../UI/Binder';
import { GodotFairyBinderHandler } from '../UI/GodotFairyBinderHandler';
import { GodotFairyGUIComponent } from './GodotFairyGUIComponent';
import { App } from '../../App/App';

export abstract class GodotAppComponent extends Node {
    private static inited: boolean = false;

    CreatePersistRootNode(): void {
        const appNode = new Node('App');

        const sceneTree = Engine.get_main_loop() as any;
        if (sceneTree && sceneTree.root) {
            sceneTree.root.addChild(appNode);
        }

        const component = new GodotFairyGUIComponent();
        appNode.add_child(component);
    }

    abstract OnAppLoad(): void;

    SetApp(app: App): void {
        App.inst = app;
    }

    _ready(): void {
        if (GodotAppComponent.inited) {
            this.queue_free();
            return;
        }

        GodotAppComponent.inited = true;

        this.CreatePersistRootNode();

        Binder.handler = GodotFairyBinderHandler;

        this.OnAppLoad()
    }

    _process(deltaTime: number): void {
        App.inst?.Update(deltaTime);
    }
}
