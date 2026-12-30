const fs = require('fs');
const path = require('path');

const bundle = path.resolve(__dirname, '../../assets/Bundles/BugBlaster');
const levels = path.join(bundle, 'prefabs/levels');
const configFile = path.join(bundle, 'config/LevelConfig.json');
const levelFile = /^level([1-9]\d*)\.prefab$/;
const MIN_SCALE = 0.8;
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

// 预制体只保存牌位。增减整组时优先补最少的图标、减最多的图标，沿用本关的图标池。
function resizeGroups(ids, count) {
    const counts = new Map();
    for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
    const add = count > ids.length;
    while (ids.length !== count) {
        const target = add ? Math.min(...counts.values()) : Math.max(...counts.values());
        const id = ids.find(value => counts.get(value) === target);
        const index = ids.lastIndexOf(id);
        if (add) ids.splice(index + 1, 0, id);
        else ids.splice(index, 1);
        counts.set(id, target + (add ? 1 : -1));
    }
}

function syncLevel(file, entry, itemUuid, changes) {
    if (!entry?.iconIds?.length) throw new Error(`${file} 缺少图标配置`);
    const filename = path.join(levels, file);
    const prefab = read(filename);
    const get = ref => prefab[ref.__id__];
    const root = get(prefab[0].data);
    const { x, y } = root._lscale;
    if (!Number.isFinite(x) || x !== y) throw new Error(`${file} 根节点需要等比缩放`);
    const count = root._children.length / 3;
    if (!count || !Number.isInteger(count) ||
        root._children.some(ref => get(get(ref)._prefab).asset.__uuid__ !== itemUuid)) {
        throw new Error(`${file} 根节点下应为整组三张的 item 预制体`);
    }
    if (x < MIN_SCALE) {
        root._lscale.x = root._lscale.y = MIN_SCALE;
        changes.set(filename, JSON.stringify(prefab, null, 2));
    }
    entry.scale = root._lscale.x;
    if (entry.iconIds.length !== count) {
        resizeGroups(entry.iconIds, count);
        entry.difficulty = Math.min(entry.difficulty, count);
    }
}

// 保留 LevelConfig.json 每关一行的格式，便于审查改动。
function formatConfig(config) {
    const lines = Object.entries(config).map(([level, entry]) => {
        const fields = Object.entries(entry).map(([key, value]) =>
            `"${key}": ${key === 'iconIds' ? '[' + value.join(', ') + ']' : JSON.stringify(value)}`);
        return `    "${level}": {${fields.join(', ')}}`;
    });
    return `{\n${lines.join(',\n')}\n}\n`;
}

function sync(files, check = false) {
    const config = read(configFile);
    const original = JSON.stringify(config);
    const changes = new Map();
    const itemUuid = read(path.join(bundle, 'prefabs/item.prefab.meta')).uuid;
    const all = !files;
    if (all) {
        files = new Set(fs.readdirSync(levels));
        for (const level of Object.keys(config)) {
            if (!files.has(`level${level}.prefab`)) throw new Error(`第${level}关缺少预制体`);
        }
    }
    for (const file of files) {
        const match = levelFile.exec(file);
        if (!match) continue;
        try {
            syncLevel(file, config[match[1]], itemUuid, changes);
        } catch (error) {
            if (all) throw error;
            // 编辑器中一关尚未排完时，其余关卡仍可同步。
            console.error('[BugBlaster]', error);
        }
    }
    if (JSON.stringify(config) !== original) changes.set(configFile, formatConfig(config));
    if (check && changes.size) throw new Error(`BugBlaster 关卡未同步：${[...changes.keys()].join(', ')}`);
    for (const [file, content] of changes) fs.writeFileSync(file, content);
    return changes.keys();
}

// Creator 保存时可能连续写入或替换多个文件。等写入结束后再统一同步。
let watcher, timer;
const pending = new Set();
exports.load = () => {
    watcher = fs.watch(levels, (_, file) => {
        if (!levelFile.test(file)) return;
        pending.add(file);
        clearTimeout(timer);
        timer = setTimeout(async () => {
            const files = [...pending];
            pending.clear();
            try {
                for (const changed of sync(files)) {
                    const relative = path.relative(bundle, changed).split(path.sep).join('/');
                    await Editor.Message.request('asset-db', 'refresh-asset', 'db://assets/Bundles/BugBlaster/' + relative);
                }
            } catch (error) {
                console.error('[BugBlaster]', error);
            }
        }, 250);
    });
};
exports.unload = () => {
    watcher?.close();
    clearTimeout(timer);
    pending.clear();
};

// 编辑器外批量更新后执行 node extensions/bug-blaster-levels，追加 --check 仅校验。
if (require.main === module) sync(null, process.argv.includes('--check'));
