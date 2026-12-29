export const reliabilityConfigEn = {
  'reliability.param.services': 'Services',
  'reliability.lastSettings': 'Settings of the last run',
  'reliability.list.runnableOnly': 'Only tests that can run now',
  'reliability.config.services': 'Services to target',
  'reliability.config.servicesRequired': 'Choose at least one service.',
  'reliability.config.entryWarning':
    'The entry gateway and sign-in serve every page. This admin page may stop responding during the test.',
  'reliability.config.range': 'From {min} to {max}. Default {default}.',
  'reliability.config.error.whole': 'Enter a whole number.',
  'reliability.config.error.range': 'Enter a number from {min} to {max}.',
  'reliability.config.summaryTitle': 'What will happen',
  'reliability.config.fix': 'Correct the fields above to see the summary.',
  'reliability.config.summary.step-load':
    'Browsing requests are sent at {rps}, then twice that, then up to {peak} requests/s, {phase} s each.',
  'reliability.config.summary.spike':
    'Browsing traffic goes from {rps} to {peak} requests/s and back, {phase} s each.',
  'reliability.config.summary.soak':
    '{rps} browsing requests/s are sent for {minutes} min. Only whole minutes are run.',
  'reliability.config.summary.breakpoint':
    'Traffic starts at {rps} requests/s and doubles while limits hold, up to {peak} requests/s.',
  'reliability.config.summary.cpu-saturation':
    '{cpuWorkers} busy loops take the CPU of: {services}, for {durationSeconds} s. Catalogue browsing is measured meanwhile.',
  'reliability.config.summary.memory-pressure':
    'Memory is filled to {memoryPercent}% of the limit on: {services}, for {durationSeconds} s. Catalogue browsing is measured meanwhile.',
  'reliability.config.summary.memory-exhaustion':
    'These services are given more memory than allowed until they are killed: {services}.',
  'reliability.config.summary.process-crash-loop':
    'These services are made to crash 3 times in a row: {services}.',
  'reliability.config.summary.service-kill':
    'One instance of each of these services is killed: {services}.',
  'reliability.config.summary.slow-dependency':
    'The catalog service answers {delayMs} ms late for a short time.',
  'reliability.config.summary.error-burst':
    '{errorPercent}% of catalog requests fail for a short time.',
  'reliability.blocked.checking': 'Checking the test runner',
  'reliability.blockedHelp.checking': 'Wait a moment.',
  'reliability.blockedHelp.disabled':
    'Use an environment that allows starting runs from this page.',
  'reliability.blockedHelp.offline':
    'Start the test runner with the command shown at the top of the test list.',
  'reliability.blockedHelp.kubernetes':
    'Connect a test runner that works against a Kubernetes cluster.',
  'reliability.blockedHelp.unsupported':
    'The connected runner lacks a setting this test needs. Add it to benchmarks/.env.<environment> in the backend repository, then restart the runner.',
  'reliability.blockedHelp.running': 'The result appears on this page when it is done.',
  'reliability.blockedHelp.busy': 'Only one test runs at a time. Wait until it finishes.',
  'reliability.runner.ready': 'Test runner connected. {ready} of {total} tests can be run now.',
  'reliability.runner.busy': '“{name}” is in progress. Other tests can start when it finishes.',
  'reliability.param.rps.label': 'Request rate',
  'reliability.param.rps.unit': 'requests/s',
  'reliability.param.rps.value': '{value} requests/s',
  'reliability.param.durationSeconds.label': 'Duration',
  'reliability.param.durationSeconds.unit': 'seconds',
  'reliability.param.durationSeconds.value': '{value} s',
  'reliability.param.cpuWorkers.label': 'CPU busy loops',
  'reliability.param.cpuWorkers.unit': 'loops',
  'reliability.param.cpuWorkers.value': '{value}',
  'reliability.param.memoryPercent.label': 'Memory to fill',
  'reliability.param.memoryPercent.unit': '% of the limit',
  'reliability.param.memoryPercent.value': '{value}%',
  'reliability.param.delayMs.label': 'Added delay',
  'reliability.param.delayMs.unit': 'ms',
  'reliability.param.delayMs.value': '{value} ms',
  'reliability.param.errorPercent.label': 'Requests that fail',
  'reliability.param.errorPercent.unit': '%',
  'reliability.param.errorPercent.value': '{value}%',
  'reliability.blocked.unreachable': 'Test runner state unknown',
  'reliability.blockedHelp.unreachable':
    'The state of the test runner could not be read. It is retried automatically. Reload the page if this persists.',
} as const

export const reliabilityConfigVi = {
  'reliability.param.services': 'Dịch vụ',
  'reliability.lastSettings': 'Cấu hình lần chạy gần nhất',
  'reliability.list.runnableOnly': 'Chỉ hiện bài chạy được ngay',
  'reliability.config.services': 'Dịch vụ cần tác động',
  'reliability.config.servicesRequired': 'Chọn ít nhất một dịch vụ.',
  'reliability.config.entryWarning':
    'Cổng vào và đăng nhập phục vụ mọi trang. Trang quản trị này có thể không phản hồi trong lúc chạy.',
  'reliability.config.range': 'Từ {min} đến {max}. Mặc định {default}.',
  'reliability.config.error.whole': 'Nhập một số nguyên.',
  'reliability.config.error.range': 'Nhập số từ {min} đến {max}.',
  'reliability.config.summaryTitle': 'Điều gì sẽ xảy ra',
  'reliability.config.fix': 'Sửa các ô ở trên để xem tóm tắt.',
  'reliability.config.summary.step-load':
    'Gửi request xem hàng ở mức {rps}, rồi gấp đôi, rồi lên tới {peak} request/giây, mỗi mức {phase} giây.',
  'reliability.config.summary.spike':
    'Lượng xem hàng đi từ {rps} lên {peak} request/giây rồi quay lại, mỗi đoạn {phase} giây.',
  'reliability.config.summary.soak':
    'Gửi {rps} request xem hàng mỗi giây trong {minutes} phút. Chỉ chạy tròn phút.',
  'reliability.config.summary.breakpoint':
    'Bắt đầu ở {rps} request/giây và nhân đôi khi còn đạt giới hạn, tối đa {peak} request/giây.',
  'reliability.config.summary.cpu-saturation':
    '{cpuWorkers} vòng lặp chiếm CPU của: {services}, trong {durationSeconds} giây. Đồng thời đo luồng xem hàng.',
  'reliability.config.summary.memory-pressure':
    'Lấp bộ nhớ tới {memoryPercent}% giới hạn của: {services}, trong {durationSeconds} giây. Đồng thời đo luồng xem hàng.',
  'reliability.config.summary.memory-exhaustion':
    'Cho các dịch vụ sau chiếm quá giới hạn bộ nhớ đến khi bị tắt: {services}.',
  'reliability.config.summary.process-crash-loop':
    'Cho các dịch vụ sau sập 3 lần liên tiếp: {services}.',
  'reliability.config.summary.service-kill': 'Tắt đột ngột một bản của mỗi dịch vụ: {services}.',
  'reliability.config.summary.slow-dependency':
    'Dịch vụ danh mục trả lời chậm {delayMs} ms trong thời gian ngắn.',
  'reliability.config.summary.error-burst':
    '{errorPercent}% request tới danh mục bị lỗi trong thời gian ngắn.',
  'reliability.blocked.checking': 'Đang kiểm tra trình chạy',
  'reliability.blockedHelp.checking': 'Chờ trong giây lát.',
  'reliability.blockedHelp.disabled': 'Dùng môi trường cho phép chạy test từ trang này.',
  'reliability.blockedHelp.offline': 'Khởi động trình chạy bằng lệnh ghi ở đầu danh sách bài.',
  'reliability.blockedHelp.kubernetes': 'Kết nối một trình chạy làm việc với cụm Kubernetes.',
  'reliability.blockedHelp.unsupported':
    'Trình chạy đang kết nối thiếu cấu hình bài này cần. Bổ sung vào benchmarks/.env.<environment> ở repo backend rồi khởi động lại trình chạy.',
  'reliability.blockedHelp.running': 'Kết quả sẽ hiện trên trang này khi xong.',
  'reliability.blockedHelp.busy': 'Mỗi lúc chỉ chạy một bài. Chờ bài kia xong.',
  'reliability.runner.ready': 'Đã kết nối trình chạy. Chạy được ngay {ready} trên {total} bài.',
  'reliability.runner.busy': 'Đang chạy bài “{name}”. Bài khác bắt đầu được khi bài này xong.',
  'reliability.param.rps.label': 'Tốc độ gửi request',
  'reliability.param.rps.unit': 'request/giây',
  'reliability.param.rps.value': '{value} request/giây',
  'reliability.param.durationSeconds.label': 'Thời gian chạy',
  'reliability.param.durationSeconds.unit': 'giây',
  'reliability.param.durationSeconds.value': '{value} giây',
  'reliability.param.cpuWorkers.label': 'Số vòng lặp chiếm CPU',
  'reliability.param.cpuWorkers.unit': 'vòng lặp',
  'reliability.param.cpuWorkers.value': '{value}',
  'reliability.param.memoryPercent.label': 'Mức lấp đầy bộ nhớ',
  'reliability.param.memoryPercent.unit': '% giới hạn',
  'reliability.param.memoryPercent.value': '{value}%',
  'reliability.param.delayMs.label': 'Độ trễ thêm vào',
  'reliability.param.delayMs.unit': 'ms',
  'reliability.param.delayMs.value': '{value} ms',
  'reliability.param.errorPercent.label': 'Tỷ lệ request bị lỗi',
  'reliability.param.errorPercent.unit': '%',
  'reliability.param.errorPercent.value': '{value}%',
  'reliability.blocked.unreachable': 'Không rõ trạng thái trình chạy',
  'reliability.blockedHelp.unreachable':
    'Không đọc được trạng thái trình chạy. Trang tự thử lại. Nếu vẫn vậy, hãy tải lại trang.',
} as const
