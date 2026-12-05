# ZiMusic 模组市场

这是 **ZiMusic** 自带的模组市场目录（ZiMusic 是 Folia 的定制复刻版）。

## 仓库结构

市场的所有内容都在 `Mod Market/` 这个文件夹里：

```
catalog.json                     市场目录（应用里的模组市场读的就是它）
Mod Market/                      模组市场本体
  <模组id>-<版本>.zip            安装包（catalog.json 里 download.url 指这里）
  previews/                      预览图（preview.url 指这里）
  mods/                          每个模组的完整源码目录（含 mod.json）
```

- 版本：**1.0.0**
- 状态：**暂不发布 Release**，仓库里只有目录、模组包与源码
- 下载地址写的是仓库内的相对路径（`/Mod%20Market/...`），应用会拼成 `raw.githubusercontent.com/ZzicoChen/ZiMusic/main` 下的绝对地址

## 修改自原作者的作品

本仓库的模组目录、模组本身都不是我原创的，全部来自原作者 **chthollyphile** 的 Folia / Folium 项目，只是按 ZiMusic 的需要重新整理、改挂到本仓库：

- 原作者 GitHub：<https://github.com/chthollyphile>
- 原作应用仓库：<https://github.com/chthollyphile/folia-major>
- 原作模组市场仓库：<https://github.com/chthollyphile/folium-compound>
- 原作市场站点：<https://folium-compound.cielaniska.top>

模组的作者、签名（`keyId` / `signedAt` / `digest`）都保持原作者与上游的原样，没有改动模组内容；`Mod Market/` 里的包与上游 `mods/` 逐一对应。

## 说明

- `Mod Market/mods/` 是上游 `mods/` 目录的原样拷贝（8 个模组 + `README.md` + `folium.d.ts`），用于对照与重打包。
- 想补全更多模组：把上游 `catalog.json` 的条目按同样格式合并进来，同时把对应的包、预览图、源码放进 `Mod Market/` 下即可，字段不用改。
- 许可与版权归原作者与各模组作者所有；本仓库只做整理与分发。
