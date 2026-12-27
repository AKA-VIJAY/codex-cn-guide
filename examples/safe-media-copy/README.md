# 批量整理素材文件名（安全副本版）

需要 Python 3.10+；无第三方依赖。samples 的三个媒体扩展名文件只是站点原创的几字节测试占位文本，不是真实音视频，也不能播放。

在解压目录执行（Windows 若使用 Python Launcher，可把 python 换为 py -3）：

    python -m unittest discover -s tests -v
    python organize.py samples organized --prefix shot
    python organize.py samples organized --prefix shot --apply

第 2 条只预览；第 3 条才复制文件到新目录 organized。若目录已存在则拒绝运行，换新目录名，不删除原件。按文件名排序而非拍摄时间；只处理一层的 MP4/MOV/JPG/JPEG/PNG/WAV，保留文件字节，后缀小写。输出不是事务：磁盘空间不足等失败会留下部分副本，不会自动删除。请在静止且可信的素材副本目录中运行，不要一边修改源目录一边执行。这不是对恶意并发文件替换的防护工具，也不保留元数据/检查格式合法性。

Codex 练习：先要求只读解释代码与测试，然后增加一个安全的扩展名（如 .webp）及对应回归测试。请先验收旧测试，再使用临时目录验证新行为；不要授权修改真实素材目录。
