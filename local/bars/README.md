# Shift 选区

在截图界面按住 Shift，鼠标下只显示一个候选框。滚轮向上选父级，向下回到子级。左键锁定当前提示框，拖动仍然自选区域。

- panels.cjs 从当前截图的像素识别相连底色、细边框和嵌套区域，并与轮廓和 Windows 控件边界合并。图像检测可以在控件查询前给出选择。
- Bounds.cs 用窗口句柄和进程号校验目标，只返回命中区域的边界及角色编号。probe.cjs 按需启动它，限制响应时间，取消选择时关闭。
- 截图窗口显示并取得焦点后，guard.cjs 才启用 shift.c 的 Windows 低级键盘钩子。它只处理当前截图窗口内新按下的实体 Shift。其他按键、开始截图前已按下的 Shift 和模拟按键直接放行。程序不修改输入法上下文或系统设置。
- 选区确定时立即停止接收新的 Shift。如果此时仍按着选区用的 Shift，仅配对处理该次松开。取消、切走、隐藏、重载、进程异常或退出都直接解除。每次启用都有独立编号，防止上次截图的延迟消息落到本次选区。
- 使用 .NET Framework x64 编译 Bounds.cs 为 bounds.exe。使用 build-shift.ps1 链接 local-shift.node，再用 build.cjs 从上一版的 main.js、clip-BQWEK11O.js 和 screenShot-DNkyzGJ5.js 构建补丁。selection 子目录放在 out/main 下。
- shapes.test.cjs 和 guard.test.cjs 检查选区层级及按键生命周期。test-shift.ps1 编译并运行 shift.test.c。native.test.cjs 使用 ControlFixture.cs 编译的独立测试窗口。ui.test.cjs 只供隔离的离屏程序副本使用。用 build-shift.ps1 的 -WireTest 参数编译 shift-wire-test.node 并仅放入测试副本的 out/main，用于检查注册、卸载及隐藏窗口私有消息。这个模块不进入正式版。
