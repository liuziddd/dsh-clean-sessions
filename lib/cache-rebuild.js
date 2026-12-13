async function confirmColdCacheWrite(cache, source) {
  throw new Error("DSH 0.3.0 已移除冷缓存写入接口（coldSnapshot），本版本暂不支持重建会话缓存；归档、删除、移动与诊断不受影响。");
}
export {
  confirmColdCacheWrite
};
