import { _decorator, assetManager, Component, Label, native, Node, profiler, Sprite, sys } from 'cc';
import { DEV } from 'cc/env';
const { ccclass, property } = _decorator;

const VersionManifest = "version.manifest";
const IOSVersionManifest = "version.manifest";
const ANDROIDVersionManifest = "assets/version.manifest";

@ccclass('Main')
export class Main extends Component {
    dafaultPanel: Node = null;
    downloadLayer: Node = null;
    loadingLayer: Node = null;
    downloadBtn: Node = null;
    quitBtn: Node = null;
    progressBar: Sprite = null;
    progressLabel: Label = null;

    timeStep: number = 1;
    lastProgressVal: number = 0;
    progressVal: number = 0;
    finished: boolean = false;

    protected onLoad(): void {
        this.dafaultPanel = this.node.getChildByName("DefaultPanel");
        this.downloadLayer = this.dafaultPanel.getChildByName("download");
        this.loadingLayer = this.dafaultPanel.getChildByName("loading");
        this.loadingLayer.active = false;

        this.downloadBtn = this.downloadLayer.getChildByName("download");
        this.quitBtn = this.downloadLayer.getChildByName("quit");

        this.progressBar = this.loadingLayer.getChildByName("Bar").getComponent(Sprite);
        this.progressLabel = this.loadingLayer.getChildByName("Label").getComponent(Label);

        this.downloadBtn.on(Node.EventType.TOUCH_END, null);
        this.quitBtn.on(Node.EventType.TOUCH_END, this.initGame.bind(this));

        DEV && (assetManager.downloader._remoteServerAddress = globalThis.remoteServerAddress)
    }

    protected start(): void {
        const isApp = sys.platform == sys.Platform.ANDROID || sys.platform == sys.Platform.IOS;
        console.log("sys.platform ====>", sys.platform);
        globalThis.RemoteMD5 = {};
        isApp && this.getAppVersion();
        isApp || this.initGame();
    }

    private isCommonCached(bundleUrl: string): boolean {
        // 原生缓存以完整 URL 为键，路径中的 MD5 对应当前 Common 版本。
        const cached = (file: string) => {
            const path = assetManager.cacheManager.getCache(`${bundleUrl}/${file}`);
            return !!path && native.fileUtils.isFileExist(path);
        };
        return cached("cc.config.json") && (cached("index.js") || cached("index.jsc"));
    }

    initGame() {
        this.downloadLayer.active = false;
        const md5 = globalThis.RemoteMD5.Common;
        const bundleUrl = md5
            ? `${assetManager.downloader.remoteServerAddress}remote/${sys.platform.toLowerCase()}/${md5}`
            : "Common";
        const showProgress = !!md5 && !this.isCommonCached(bundleUrl);
        this.dafaultPanel.active = showProgress;
        if (showProgress) {
            this.loadingLayer.active = true;
            this.progressBar.fillRange = 0;
            this.progressLabel.string = "0%";
            this.timeStep = 50;
            this.updateProgress();
        }

        assetManager.loadBundle(bundleUrl, (err, bundle) => {
            if (err) {
                return console.error(err);
            }
            bundle.preloadDir("textures/gameIcon", (err, data) => {
                if (err) {
                    return console.error(err);
                }
                if (!showProgress) {
                    this.enterGame();
                    return;
                }
                this.finished = true;
                this.timeStep = 200;
                if (this.lastProgressVal === 99) this.updateProgress();
            })
        });
    }

    getAppVersion() {
        let url = assetManager.downloader.remoteServerAddress + "remote/" + VersionManifest;
        url += `?t=${Date.now()}`;
        console.log("getVersion ===>", url);

        this.file(url, (res) => {
            const json = JSON.parse(res);
            console.log("<-------------- getVersion -------------->");
            console.log(res);
            console.log(json.android);
            console.log(json.ios);
            sys.platform == sys.Platform.ANDROID && this.getBundleConfig(json.android);
            sys.platform == sys.Platform.IOS && this.getBundleConfig(json.ios);
        });
    }

    private ArrayBufferToString(_data: ArrayBuffer): string {
        const uint8Array = new Uint8Array(_data)
        const decoder = new TextDecoder('utf-8')
        return decoder.decode(uint8Array)
    }

    // 读文件之前,文件一定存在
    private ReadStringFromFile(filePath: string): string {
        const fileArrayBuffer = native.fileUtils.getDataFromFile(filePath)
        return this.ArrayBufferToString(fileArrayBuffer)
    }

    getBundleConfig(version: string) {
        const platform = sys.platform.toLowerCase();
        const url = `${assetManager.downloader.remoteServerAddress}remote/${platform}/${version}.manifest`;
        console.log("getBundleConfig ===>", url);

        this.file(url, (res) => {
            const json = JSON.parse(res);
            this.versionContrast(json);
        });
    }

    versionContrast(json) {
        const PackagedVersionManifest = sys.platform == sys.Platform.IOS ? IOSVersionManifest : ANDROIDVersionManifest;
        const fullPath = native.fileUtils.fullPathForFilename(PackagedVersionManifest);
        console.log("fullPath =====>", fullPath);

        if (!fullPath) {
            console.error("Packaged version manifest was not found:", PackagedVersionManifest);
            return;
        }

        const pkgStrData = this.ReadStringFromFile(fullPath);
        console.log("pkgStrData =====>", pkgStrData);
        const pkgJsonData = JSON.parse(pkgStrData)
        // MD5 URLs create an MD5 cache folder, but resource downloads use the
        // bundle name from cc.config.json. iOS requires that folder to exist.
        const cacheDir = assetManager.cacheManager.cacheDir;
        for (const bundleName of Object.keys(json.bundles)) {
            const bundleCacheDir = `${cacheDir}/${bundleName}`;
            if (!native.fileUtils.isDirectoryExist(bundleCacheDir)
                && !native.fileUtils.createDirectory(bundleCacheDir)) {
                console.error("Failed to create bundle cache directory:", bundleCacheDir);
                return;
            }
        }
        Object.keys(json.bundles).forEach(key => {
            globalThis.RemoteMD5[key] = json.bundles[key];
        })
        if (pkgJsonData.version != json.version) {
            this.downloadLayer.active = true;
            this.dafaultPanel.active = true;
            return;
        }
        this.initGame();
    }

    file(url, sCb) {
        fetch(url, {
            cache: 'no-store',
            headers: {
                'Cache-Control': 'no-cache, no-store, max-age=0',
                'Pragma': 'no-cache',
                'Expires': '0',
            },
        }).then(response => {
            if (response.ok) {
                response.text().then(data => {
                    sCb && sCb(data);
                })
            } else {
                console.error("FILE ERROR ==>", url);
            }
        }).catch(error => {
            console.error("FILE ERROR ==>", url);
            console.error(error);
        })
    }

    updateProgress() {
        this.progressVal += this.timeStep;
        const progress = Math.min(this.progressVal >> 9, this.finished ? 100 : 99);
        if (progress > this.lastProgressVal) {
            this.progressBar.fillRange = progress * 0.01;
            this.progressLabel.string = `${progress}%`;
            this.lastProgressVal = progress;
        }
        // 慢速下载时停在 99%，预加载完成后继续。
        if (!this.finished && progress === 99) return;
        if (progress < 100) {
            requestAnimationFrame(this.updateProgress.bind(this));
            return;
        }
        this.scheduleOnce(() => this.enterGame(), 0.5);
    }

    private enterGame() {
        this.node.addComponent("GameController");
        this.dafaultPanel.destroy();
        this.destroy();
    }
}
