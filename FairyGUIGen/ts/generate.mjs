#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "../../../..");

const RESERVED_WORDS = new Set([
    "break", "case", "catch", "class", "const", "continue", "debugger", "default",
    "delete", "do", "else", "enum", "export", "extends", "false", "finally", "for",
    "function", "if", "import", "in", "instanceof", "new", "null", "return", "super",
    "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while",
    "with", "as", "implements", "interface", "let", "package", "private", "protected",
    "public", "static", "yield", "any", "boolean", "constructor", "declare", "get",
    "module", "require", "number", "set", "string", "symbol", "type", "from", "of",
]);

const RESERVED_PROPS = new Set([
    ...RESERVED_WORDS,
    "view", "binder", "initialized", "destroyed",
    "GetView", "GetBinder", "GetChild", "Destroy", "Initialize",
    "BindChildren", "OnInitialize", "OnDestroy", "IsDestroyed",
    "PACKAGE", "RESOURCE", "PACKAGE_PATH", "ITEMS", "Create", "Wrap",
    "id", "name", "text", "title", "icon", "selected", "selectedIcon",
    "titleColor", "titleFontSize", "changeStateOnClick", "group", "parent",
    "visible", "width", "height", "x", "y", "alpha", "rotation", "scale",
    "scaleX", "scaleY", "pivot", "touchable", "grayed", "sortingOrder",
    "skewX", "skewY", "tooltips", "resourceURL", "disabled",
    "viewWidth", "viewHeight", "opaque", "mask", "scrollPane",
    "numChildren", "initSize", "position", "size",
]);

function fail(message) {
    console.error(message);
    process.exit(1);
}

function showHelp() {
    console.log(`FairyGUI XML to TypeScript UI generator

Usage:
  node script/Fundation/FairyGUIGen/ts/generate.mjs <input> [options]

Input:
  FairyGUI project "assets" directory, a package directory, or a package.xml file.
  The editor XML project is used; .fui binary files are not parsed.

Options:
  --out <dir>        Output directory (default: script/GenUI)
  --pkg-root <path>  Godot resource root for packages (default: res://Resources/UI)
  --runtime <dir>    Runtime UI directory (default: script/Fundation/UI)
  --only <a,b>       Only generate these package names
  --clean            Remove generated package directories before writing
  --help             Show this help

Examples:
  node script/Fundation/FairyGUIGen/ts/generate.mjs UI/UIProject/assets
  node script/Fundation/FairyGUIGen/ts/generate.mjs UI/UIProject/assets/VirtualList --out script/GenUI
`);
}

function parseArgs(argv) {
    const result = {
        input: null,
        out: path.join(repoRoot, "script/GenUI"),
        pkgRoot: "res://Resources/UI",
        runtime: path.join(repoRoot, "script/Fundation/UI"),
        only: null,
        clean: false,
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];

        if (arg === "--help" || arg === "-h") {
            showHelp();
            process.exit(0);
        } else if (arg === "--out") {
            result.out = path.resolve(argv[++i]);
        } else if (arg === "--pkg-root") {
            result.pkgRoot = argv[++i];
        } else if (arg === "--runtime") {
            result.runtime = path.resolve(argv[++i]);
        } else if (arg === "--only") {
            result.only = new Set(
                (argv[++i] || "")
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean),
            );
        } else if (arg === "--clean") {
            result.clean = true;
        } else if (!result.input) {
            result.input = path.resolve(arg);
        } else {
            fail(`Unknown argument: ${arg}`);
        }
    }

    if (!result.input) {
        showHelp();
        process.exit(1);
    }

    return result;
}

function decodeEntities(value) {
    return String(value)
        .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)))
        .replace(/&#([0-9]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&");
}

function findTagEnd(text, start) {
    let quote = null;

    for (let i = start + 1; i < text.length; i++) {
        const ch = text[i];

        if (quote) {
            if (ch === quote) quote = null;
        } else if (ch === '"' || ch === "'") {
            quote = ch;
        } else if (ch === ">") {
            return i;
        }
    }

    return -1;
}

function parseXml(text) {
    const document = { name: "#document", attrs: {}, children: [] };
    const stack = [document];
    let index = 0;

    while (index < text.length) {
        const lt = text.indexOf("<", index);
        if (lt < 0) break;

        if (text.startsWith("<!--", lt)) {
            const end = text.indexOf("-->", lt + 4);
            index = end < 0 ? text.length : end + 3;
            continue;
        }

        if (text.startsWith("<![CDATA[", lt)) {
            const end = text.indexOf("]]>", lt + 9);
            index = end < 0 ? text.length : end + 3;
            continue;
        }

        if (text.startsWith("<?", lt)) {
            const end = text.indexOf("?>", lt + 2);
            index = end < 0 ? text.length : end + 2;
            continue;
        }

        if (text.startsWith("<!", lt)) {
            const end = findTagEnd(text, lt + 1);
            index = end < 0 ? text.length : end + 1;
            continue;
        }

        const gt = findTagEnd(text, lt);
        if (gt < 0) break;

        let inner = text.slice(lt + 1, gt);
        let selfClosing = false;

        if (inner.endsWith("/")) {
            selfClosing = true;
            inner = inner.slice(0, -1);
        }

        if (inner.startsWith("/")) {
            const name = inner.slice(1).trim();

            for (let i = stack.length - 1; i > 0; i--) {
                if (stack[i].name === name) {
                    stack.length = i;
                    break;
                }
            }

            index = gt + 1;
            continue;
        }

        const nameMatch = inner.match(/^([A-Za-z_][A-Za-z0-9_.:-]*)/);
        if (!nameMatch) {
            index = gt + 1;
            continue;
        }

        const attrs = {};
        const attrRe = /([A-Za-z_][A-Za-z0-9_.:-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
        let match;

        while ((match = attrRe.exec(inner)) !== null) {
            const raw = match[3] !== undefined ? match[3] : match[4];
            attrs[match[1]] = decodeEntities(raw);
        }

        const node = { name: nameMatch[1], attrs, children: [] };
        stack[stack.length - 1].children.push(node);

        if (!selfClosing) stack.push(node);
        index = gt + 1;
    }

    return document.children[0] || { name: "#document", attrs: {}, children: [] };
}

function readXmlFile(file) {
    return parseXml(fs.readFileSync(file, "utf8"));
}

function firstChild(node, name) {
    if (!node || !node.children) return null;
    return node.children.find((child) => child.name === name) || null;
}

function sanitizeIdentifier(value) {
    let result = String(value ?? "").trim();
    result = result.replace(/[^A-Za-z0-9_$]/g, "_");
    if (!result) result = "_";
    if (!/^[A-Za-z_$]/.test(result)) result = `_${result}`;
    if (RESERVED_WORDS.has(result)) result = `_${result}`;
    return result;
}

function relativeImport(fromDir, targetWithoutExt) {
    let result = path.relative(fromDir, targetWithoutExt).replace(/\\/g, "/");
    if (!result.startsWith(".")) result = `./${result}`;
    return result;
}

function relativeFile(fromDir, targetFile) {
    let result = path.relative(fromDir, targetFile).replace(/\\/g, "/");
    if (!result.startsWith(".")) result = `./${result}`;
    return result;
}

function findPackageFiles(input) {
    const stat = fs.statSync(input);

    if (stat.isFile()) {
        return path.basename(input).toLowerCase() === "package.xml" ? [input] : [];
    }

    const results = [];
    const ignored = new Set([".git", ".godot", "node_modules", "library", "temp"]);

    const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (entry.isDirectory()) {
                if (ignored.has(entry.name)) continue;
                walk(path.join(dir, entry.name));
            } else if (entry.name.toLowerCase() === "package.xml") {
                results.push(path.join(dir, entry.name));
            }
        }
    };

    walk(input);
    results.sort();
    return results;
}

function loadPackage(packageFile) {
    const root = readXmlFile(packageFile);
    const publish = firstChild(root, "publish");
    const name = publish?.attrs?.name || path.basename(path.dirname(packageFile));
    const dir = path.dirname(packageFile);
    const resources = [];
    const resourcesNode = firstChild(root, "resources");

    for (const node of resourcesNode?.children || []) {
        if (node.name !== "component") continue;

        const rawName = node.attrs.name || "";
        if (!rawName.toLowerCase().endsWith(".xml")) continue;

        const resourcePath = (node.attrs.path || "/").replace(/^\/+|\/+$/g, "");
        resources.push({
            id: node.attrs.id,
            name: rawName.replace(/\.xml$/i, ""),
            rawName,
            file: path.join(dir, resourcePath, rawName),
            exported: node.attrs.exported === "true",
            pkg: null,
        });
    }

    const pkg = {
        id: root.attrs.id || "",
        name,
        dir,
        file: packageFile,
        dirName: "",
        resources,
        resourcesById: new Map(),
        components: [],
        componentByResourceId: new Map(),
    };

    for (const resource of resources) {
        resource.pkg = pkg;
        pkg.resourcesById.set(resource.id, resource);

        if (!fs.existsSync(resource.file)) {
            console.warn(`Missing component file: ${resource.file}`);
            continue;
        }

        const componentRoot = readXmlFile(resource.file);
        const displayList = firstChild(componentRoot, "displayList");
        const children = [];

        for (const node of displayList?.children || []) {
            const extensionNode = (node.children || []).find((child) =>
                ["Button", "Label", "ProgressBar", "Slider", "ComboBox", "ScrollBar"].includes(child.name),
            );

            children.push({
                tag: node.name,
                attrs: node.attrs || {},
                extension: extensionNode?.name || null,
            });
        }

        pkg.components.push({
            pkg,
            resource,
            root: componentRoot,
            extension: componentRoot.attrs?.extention || null,
            controllers: (componentRoot.children || [])
                .filter((node) => node.name === "controller")
                .map((node) => node.attrs || {}),
            transitions: (componentRoot.children || [])
                .filter((node) => node.name === "transition")
                .map((node) => node.attrs || {}),
            children,
            className: "",
            fileBase: "",
        });
    }

    for (const component of pkg.components) {
        pkg.componentByResourceId.set(component.resource.id, component);
    }

    return pkg;
}

function assignNames(packages) {
    const usedDirs = new Map();

    for (const pkg of packages) {
        let base = sanitizeIdentifier(pkg.name);
        let dirName = base;
        let index = 2;

        while (usedDirs.has(dirName.toLowerCase())) {
            dirName = `${base}_${index++}`;
        }

        usedDirs.set(dirName.toLowerCase(), pkg);
        pkg.dirName = dirName;

        const usedFiles = new Map();

        for (const component of pkg.components) {
            let baseFile = sanitizeIdentifier(component.resource.name) || "UI";
            let fileName = baseFile;
            let fileIndex = 2;

            while (usedFiles.has(fileName.toLowerCase())) {
                fileName = `${baseFile}_${fileIndex++}`;
            }

            usedFiles.set(fileName.toLowerCase(), component);
            component.fileBase = fileName;
        }

        const usedClasses = new Map();

        for (const component of pkg.components) {
            let baseClass = `UI_${sanitizeIdentifier(pkg.name)}_${sanitizeIdentifier(component.resource.name)}`;
            let className = baseClass;
            let classIndex = 2;

            while (usedClasses.has(className.toLowerCase())) {
                className = `${baseClass}_${classIndex++}`;
            }

            usedClasses.set(className.toLowerCase(), component);
            component.className = className;
        }
    }
}

function parseUiUrl(url) {
    if (!url || !url.startsWith("ui://")) return null;

    const rest = url.slice(5);
    const slash = rest.indexOf("/");

    if (slash >= 0) {
        return { pkg: rest.slice(0, slash), item: rest.slice(slash + 1) };
    }

    if (rest.length > 8) {
        return { pkg: rest.slice(0, 8), item: rest.slice(8) };
    }

    return null;
}

function extensionType(extension) {
    switch (extension) {
        case "Button":
            return "GButton";
        case "Label":
            return "GLabel";
        case "ProgressBar":
            return "GProgressBar";
        case "Slider":
            return "GSlider";
        case "ComboBox":
            return "GComboBox";
        case "ScrollBar":
            return "GScrollBar";
        default:
            return "GComponent";
    }
}

function resolvePackage(packageByName, packageById, value) {
    return packageByName.get(value) || packageById.get(value) || null;
}

function resolveDefaultItem(pkg, packageByName, packageById, url) {
    const ref = parseUiUrl(url);
    if (!ref) return null;

    const targetPkg = resolvePackage(packageByName, packageById, ref.pkg);
    if (!targetPkg) return null;

    return targetPkg.componentByResourceId.get(ref.item) || null;
}

function resolveNestedComponent(pkg, attrs, packageByName, packageById) {
    if (attrs.src && attrs.src.startsWith("ui://")) {
        const ref = parseUiUrl(attrs.src);
        if (!ref) return null;
        const targetPkg = resolvePackage(packageByName, packageById, ref.pkg);
        return targetPkg ? targetPkg.componentByResourceId.get(ref.item) || null : null;
    }

    const targetPkg = attrs.pkg ? resolvePackage(packageByName, packageById, attrs.pkg) : pkg;
    if (!targetPkg) return null;

    return targetPkg.componentByResourceId.get(attrs.src) || null;
}

function resolveChild(pkg, child, packageByName, packageById) {
    const attrs = child.attrs || {};
    const rawName = attrs.name || attrs.id || "";
    const info = {
        tag: child.tag,
        rawName,
        type: "GuiObject",
        nestedComponent: null,
        itemComponent: null,
    };

    if (child.tag === "component") {
        const nested = resolveNestedComponent(pkg, attrs, packageByName, packageById);

        if (nested) {
            info.type = nested.className;
            info.nestedComponent = nested;
        } else {
            info.type = extensionType(child.extension || attrs.extention);
        }

        return info;
    }

    switch (child.tag) {
        case "text":
            info.type = "GTextField";
            break;
        case "richtext":
            info.type = "GRichTextField";
            break;
        case "loader":
            info.type = "GLoader";
            break;
        case "list":
            info.type = attrs.treeView === "true" ? "GTree" : "GList";
            info.itemComponent = resolveDefaultItem(pkg, packageByName, packageById, attrs.defaultItem);
            break;
        case "group":
            info.type = "GGroup";
            break;
        case "image":
        case "graph":
        case "jta":
        default:
            info.type = "GuiObject";
            break;
    }

    return info;
}

function uniqueProperty(base, used) {
    let prop = sanitizeIdentifier(base);
    if (RESERVED_PROPS.has(prop)) prop = `_${prop}`;

    let result = prop;
    let index = 2;

    while (used.has(result)) {
        result = `${prop}_${index++}`;
    }

    used.add(result);
    return result;
}

function buildComponentFile(component, context) {
    const { packages, packageByName, packageById, outDir, runtimeDir, pkgRoot } = context;
    const pkg = component.pkg;
    const componentDir = path.join(outDir, pkg.dirName);
    const componentFile = path.join(componentDir, `${component.fileBase}.ts`);
    const fairyguiRef = relativeFile(componentDir, path.join(runtimeDir, "fairygui.d.ts"));
    const uiViewImport = relativeImport(componentDir, path.join(runtimeDir, "UIView"));
    const imports = new Map();
    const usedProps = new Set();
    const childBindings = [];
    const controllerBindings = [];
    const transitionBindings = [];
    const destroyBindings = [];
    const itemEntries = [];
    const fields = [];
    let hasNested = false;

    const addImport = (targetComponent) => {
        if (!targetComponent) return;

        const targetFile = path.join(outDir, targetComponent.pkg.dirName, targetComponent.fileBase);
        const currentFile = path.join(componentDir, component.fileBase);

        if (path.resolve(targetFile) === path.resolve(currentFile)) return;
        imports.set(targetComponent.className, relativeImport(componentDir, targetFile));
    };

    for (const controller of component.controllers) {
        const rawName = controller.name || "";
        if (!rawName) continue;

        const prop = uniqueProperty(`ctrl_${rawName}`, usedProps);
        fields.push(`    ${prop}!: GController;`);
        controllerBindings.push(`        this.${prop} = this.GetView().getController(${JSON.stringify(rawName)}) as GController;`);
    }

    for (const transition of component.transitions) {
        const rawName = transition.name || "";
        if (!rawName) continue;

        const prop = uniqueProperty(`trans_${rawName}`, usedProps);
        fields.push(`    ${prop}!: Transition;`);
        transitionBindings.push(`        this.${prop} = this.GetView().getTransition(${JSON.stringify(rawName)}) as Transition;`);
    }

    for (const child of component.children) {
        const info = resolveChild(pkg, child, packageByName, packageById);
        if (!info.rawName) continue;

        const prop = uniqueProperty(info.rawName, usedProps);
        fields.push(`    ${prop}!: ${info.type};`);

        if (info.nestedComponent) {
            addImport(info.nestedComponent);
            childBindings.push(`        const child_${prop} = this.GetChild(${JSON.stringify(info.rawName)}) as GComponent | null;`);
            childBindings.push(`        if (child_${prop}) this.${prop} = ${info.type}.Wrap(child_${prop});`);
            destroyBindings.push(`        this.${prop}?.Destroy();`);
            hasNested = true;
        } else {
            childBindings.push(`        this.${prop} = this.GetChild(${JSON.stringify(info.rawName)}) as ${info.type};`);
        }

        if (info.itemComponent) {
            addImport(info.itemComponent);
            itemEntries.push(`        ${prop}: ${info.itemComponent.className},`);
        }
    }

    const importLines = [`import { UIView } from ${JSON.stringify(uiViewImport)};`];

    for (const [className, importPath] of [...imports.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        importLines.push(`import { ${className} } from ${JSON.stringify(importPath)};`);
    }

    const lines = [
        `/// <reference path=${JSON.stringify(fairyguiRef)} />`,
        "",
        ...importLines,
        "",
        `export class ${component.className} extends UIView {`,
        `    static readonly PACKAGE: string = ${JSON.stringify(pkg.name)};`,
        `    static readonly RESOURCE: string = ${JSON.stringify(component.resource.name)};`,
        `    static readonly PACKAGE_PATH: string = ${JSON.stringify(`${pkgRoot.replace(/\/+$/g, "")}/${pkg.name}`)};`,
    ];

    if (itemEntries.length > 0) {
        lines.push("    static readonly ITEMS = {");
        lines.push(...itemEntries);
        lines.push("    };");
    }

    if (fields.length > 0) {
        lines.push("");
        lines.push(...fields);
    }

    lines.push("");
    lines.push(`    static Create(): ${component.className} | null {`);
    lines.push(`        return UIView.CreateView(${component.className});`);
    lines.push("    }");
    lines.push("");
    lines.push(`    static Wrap(comp: GComponent): ${component.className} {`);
    lines.push(`        return UIView.WrapView(${component.className}, comp);`);
    lines.push("    }");
    lines.push("");
    lines.push("    protected BindChildren(): void {");

    const bindings = [...controllerBindings, ...transitionBindings, ...childBindings];
    lines.push(...(bindings.length > 0 ? bindings : []));
    lines.push("    }");

    if (hasNested) {
        lines.push("");
        lines.push("    protected OnDestroy(): void {");
        lines.push(...destroyBindings);
        lines.push("    }");
    }

    lines.push("}");
    lines.push("");
    lines.push(`export interface ${component.className} extends ${extensionType(component.extension)} {}`);
    lines.push("");

    return { file: componentFile, content: lines.join("\n"), itemEntries };
}

function buildPackageIndex(pkg, context) {
    const { outDir, runtimeDir, pkgRoot } = context;
    const packageDir = path.join(outDir, pkg.dirName);
    const fairyguiRef = relativeFile(packageDir, path.join(runtimeDir, "fairygui.d.ts"));
    const uiViewImport = relativeImport(packageDir, path.join(runtimeDir, "UIView"));
    const prefix = sanitizeIdentifier(pkg.name);
    const lines = [
        `/// <reference path=${JSON.stringify(fairyguiRef)} />`,
        "",
        `import { UIView } from ${JSON.stringify(uiViewImport)};`,
        "",
        `export const ${prefix}_PACKAGE_NAME: string = ${JSON.stringify(pkg.name)};`,
        `export const ${prefix}_PACKAGE_PATH: string = ${JSON.stringify(`${pkgRoot.replace(/\/+$/g, "")}/${pkg.name}`)};`,
        "",
        `export function ${prefix}_AddPackage(packagePath: string = ${prefix}_PACKAGE_PATH): void {`,
        "    UIView.EnsurePackage(packagePath);",
        "}",
        "",
    ];

    for (const component of pkg.components) {
        lines.push(`export * from ${JSON.stringify(`./${component.fileBase}`)};`);
    }

    lines.push("");
    return { file: path.join(packageDir, "index.ts"), content: lines.join("\n") };
}

function expandSelection(selected, packages, packageByName, packageById) {
    const set = new Set(selected);
    let changed = true;

    while (changed) {
        changed = false;

        for (const pkg of [...set]) {
            for (const component of pkg.components) {
                for (const child of component.children) {
                    const info = resolveChild(pkg, child, packageByName, packageById);

                    for (const dependency of [info.nestedComponent, info.itemComponent]) {
                        if (dependency && !set.has(dependency.pkg)) {
                            set.add(dependency.pkg);
                            changed = true;
                        }
                    }
                }
            }
        }
    }

    return packages.filter((pkg) => set.has(pkg));
}

function writeFile(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, "utf8");
}

function main() {
    const args = parseArgs(process.argv.slice(2));

    if (args.input.toLowerCase().endsWith(".fui")) {
        fail("Direct .fui binary parsing is not supported. Point the generator at the FairyGUI editor XML project assets directory instead.");
    }

    if (path.parse(args.out).root.toLowerCase() !== path.parse(args.runtime).root.toLowerCase()) {
        fail("Output directory and runtime directory must be on the same drive.");
    }

    const packageFiles = findPackageFiles(args.input);

    if (packageFiles.length === 0) {
        fail(`No package.xml found under: ${args.input}`);
    }

    const packages = packageFiles.map(loadPackage).filter((pkg) => pkg.components.length > 0);
    assignNames(packages);

    const packageByName = new Map();
    const packageById = new Map();

    for (const pkg of packages) {
        packageByName.set(pkg.name, pkg);
        if (pkg.id) packageById.set(pkg.id, pkg);
    }

    const selectedPackages = args.only
        ? expandSelection(packages.filter((pkg) => args.only.has(pkg.name)), packages, packageByName, packageById)
        : packages;

    if (args.clean) {
        for (const pkg of selectedPackages) {
            fs.rmSync(path.join(args.out, pkg.dirName), { recursive: true, force: true });
        }
    }

    const context = {
        packages,
        packageByName,
        packageById,
        outDir: args.out,
        runtimeDir: args.runtime,
        pkgRoot: args.pkgRoot,
    };

    let componentCount = 0;

    for (const pkg of selectedPackages) {
        for (const component of pkg.components) {
            const generated = buildComponentFile(component, context);
            writeFile(generated.file, generated.content);
            componentCount++;
        }

        const index = buildPackageIndex(pkg, context);
        writeFile(index.file, index.content);
    }

    fs.mkdirSync(args.out, { recursive: true });

    const generatedPackageDirs = fs.readdirSync(args.out, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .filter((entry) => fs.existsSync(path.join(args.out, entry.name, "index.ts")))
        .map((entry) => entry.name)
        .sort();

    const rootLines = generatedPackageDirs.map((dirName) => `export * from ${JSON.stringify(`./${dirName}`)};`);
    writeFile(path.join(args.out, "index.ts"), `${rootLines.join("\n")}\n`);

    console.log(`Generated ${componentCount} component file(s) from ${selectedPackages.length} package(s) into ${args.out}`);
}

main();
