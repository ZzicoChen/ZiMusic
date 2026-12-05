# 音域回响 Sonic Resonance

Folia / Folium 的三维背景：数万根发光柱子组成地形，8 个频段分别驱动不同起伏，低频涟漪扩散、漂浮方块随脉冲呼吸，配色跟随主题；轨道相机拖动转视角、双指缩放、双击回正，陀螺仪视差默认关闭。

![音域回响](preview.jpg)

- 模组 id：`sonic-bg`
- 版本：2.1.3
- 作者：furry-maimai-fork（https://github.com/furry-maimai-fork）
- 权限：无。纯渲染端，不联网，不读写宿主数据。
- 入口：`client.mjs`；在 `folium.registries.backgrounds` 注册背景 `sonic`。

## 安装

把模组文件夹 `sonic-bg`（`mod.json` 所在的那一层）整个放进 Folia 的用户模组目录 `mods/`（Windows：`%APPDATA%\Folia\mods\`）。重载后在「设置 → 模组」里启用，再到背景设置里选择「音域回响」。

## 来源与许可

本模组是 **Folia 社区版** 中「音域回响」背景的移植，并改写成 Folium 模组入口。原始实现与移植链路如下：

| 来源 | 作者 / 维护者 | 许可证 | 地址 |
| --- | --- | --- | --- |
| Mineradio：`sonic-topography-preset.js` 地形与漂浮方块的原始实现 | XxHuberrr | GPL-3.0-only | https://github.com/XxHuberrr/Mineradio-paused |
| Folia 社区版：React / TypeScript 移植（`src/components/visualizer/backgrounds/sonic/`、`orbitStage.ts`、`gyroTilt.ts`） | Folia-CE 社区版贡献者；该部分提交作者为 maimai993 | AGPL-3.0 | https://github.com/Folia-CE/folia-sonnet |
| 本模组：Folium 背景挂载与改写 | furry-maimai-fork | AGPL-3.0 | https://github.com/furry-maimai-fork/sonic-bg |

本模组整体以 **GNU Affero General Public License v3.0** 发布，许可证全文见 [LICENSE](LICENSE)。Mineradio 的 GPL-3.0 部分按 AGPL-3.0 第 13 条与 AGPL 作品组合分发；原始版权归 XxHuberrr 与 Folia 社区版贡献者所有。

Folia 社区版中 `sonic` 部分的提交作者为 `maimai993`，与本模组提交者为同一人；`mod.json` 的 `author` 因而使用提交账号 `furry-maimai-fork`，不再使用社区版项目名 `Folia-CE`。

随包第三方组件：

- three.js r185（`vendor/three.module.min.js`、`vendor/three.core.min.js`、`vendor/OrbitControls.js`），MIT，许可证见 [`vendor/THREE-LICENSE`](vendor/THREE-LICENSE)。

## 2.1.0 默认镜头角度

- 设置新增「默认俯角」（-35°～52°，默认 35°）和「默认水平角」（-60°～60°，默认 0°）。
- 修正 OrbitStage 构造时把相机固定回平视的问题：现在初始视角、双击归正、闲置归位都回到设置的角度。
- 改角度只移动相机，不重建地形；拖动后双击仍会回到设置的角度。

## 2.1.2 小方块边缘

- 渲染器打开 MSAA（ntialias: true），并按设备像素比出图，不再用 1x 渲染再放大到 mirror 的分辨率。
- 漂浮小方块的硬边在镜头缓慢移动时不会再一闪一闪，代价是 GPU 占用略高。

## 2.1.3 边缘抗锯齿

- 改成离屏 FXAA：先按原生 dpr 渲染到 target，再用 5 点采样做一次边缘平滑，最后画到 mirror。
- 不再用 2x / 3x 超采样（那会把低端设备拖到个位数帧率）；FXAA 的开销低得多。
- 小方块和远处地形柱子的硬边会柔一档，闪烁感明显减弱。

## 说明

- 纯渲染端：没有 `main` 入口，不声明任何 permission、`embedOrigins` 或 `experimental`。
- 设置项：密度、幅度、范围、垂直、景深、发光、平滑、锐利；默认镜头俯角 / 水平角；轨道相机与陀螺仪视差。
- 代码结构：`client.mjs` 注册背景与设置；`stage.mjs` 负责地形、帧循环与交互；`lib/` 是从社区版对应文件移植的着色器、主题、轨道相机与陀螺仪。
- 2.0.1 起默认机位改为上方斜俯视（俯角 35°）；2.0.2 仅补作者字段、许可证与来源说明，未改渲染代码；2.1.0 新增默认镜头角度设置，并修正初始视角被重置为平视的问题；2.1.1 预览图换成实机画面；2.1.2 打开 MSAA 并按 DPR 渲染；2.1.3 改用离屏 FXAA，压小方块和远处地形柱子的边缘闪烁。
