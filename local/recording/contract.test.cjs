"use strict";
const assert=require("node:assert/strict"),kit=require("./engine.cjs");
let cfg={settings:{video:{irEnabled:false,irBufferLength:30},shortcuts:{DVRToggle:[18,16,121],DVRSave:[18,121],RecordToggle:[18,120]}}};
assert.equal(kit.nvidia(cfg,'enable'),"enable");assert.throws(()=>kit.nvidia(cfg,'replay'));
cfg.settings.video.irEnabled=true;assert.equal(kit.nvidia(cfg,'replay'),'replay');assert.throws(()=>kit.nvidia(cfg,'enable'));
cfg.settings.video.irBufferLength=300;assert.throws(()=>kit.nvidia(cfg,'replay'));
assert.equal(kit.nvidia(cfg,'full'),'full');
cfg.settings.shortcuts.RecordToggle=[18,83];assert.throws(()=>kit.nvidia(cfg,'full'));
console.log("PASS NVIDIA shortcut mapping, stale state rejection");
