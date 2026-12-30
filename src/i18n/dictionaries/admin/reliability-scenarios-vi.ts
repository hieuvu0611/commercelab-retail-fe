export const reliabilityScenariosVi = {
  'reliability.scenario.step-load.name': 'Tải tăng dần',
  'reliability.scenario.step-load.description':
    'Lượng khách tăng dần theo ba bậc, bậc sau gấp đôi bậc trước.',
  'reliability.scenario.step-load.why':
    'Cho biết hệ thống có giữ được tốc độ khi khách đông lên từ từ.',
  'reliability.scenario.step-load.step1':
    'Gửi request xem hàng ở tốc độ đã chọn trong một phần ba thời gian',
  'reliability.scenario.step-load.step2': 'Tăng gấp đôi trong một phần ba tiếp theo',
  'reliability.scenario.step-load.step3': 'Tăng gấp đôi lần nữa trong một phần ba cuối',
  'reliability.scenario.step-load.impact': 'Tạo tải thật trong lúc chạy. Trang có thể chậm đi.',
  'reliability.scenario.spike.name': 'Tăng tải đột biến',
  'reliability.scenario.spike.description':
    'Lượng khách tăng gấp 10 lần ngay lập tức, như lúc mở flash sale, rồi giảm lại.',
  'reliability.scenario.spike.why':
    'Tăng đột ngột khó hơn tăng dần vì hệ thống không có thời gian chuẩn bị.',
  'reliability.scenario.spike.step1': 'Gửi request ở tốc độ đã chọn trong một phần ba thời gian',
  'reliability.scenario.spike.step2': 'Tăng vọt gấp mười lần trong một phần ba tiếp theo',
  'reliability.scenario.spike.step3': 'Trở về tốc độ đã chọn trong một phần ba cuối',
  'reliability.scenario.spike.impact': 'Tạo tải lớn trong lúc chạy. Trang có thể chậm đi.',
  'reliability.scenario.soak.name': 'Chạy bền',
  'reliability.scenario.soak.description': 'Giữ một mức tải đều trong thời gian dài.',
  'reliability.scenario.soak.why': 'Một số lỗi chỉ lộ ra sau khi chạy lâu, ví dụ bộ nhớ tăng dần.',
  'reliability.scenario.soak.step1': 'Gửi request ở tốc độ đã chọn',
  'reliability.scenario.soak.step2': 'Giữ nguyên tốc độ trong thời gian đã chọn',
  'reliability.scenario.soak.step3': 'Đo tỷ lệ lỗi và độ trễ của cả bài',
  'reliability.scenario.soak.impact':
    'Tạo tải đều trong suốt bài. Vài phút chưa đủ để kết luận về độ bền.',
  'reliability.scenario.breakpoint.name': 'Điểm gãy',
  'reliability.scenario.breakpoint.description':
    'Nhân đôi tải liên tục cho đến khi hệ thống vượt giới hạn.',
  'reliability.scenario.breakpoint.why': 'Cho biết sức chịu tối đa, để biết khi nào cần thêm máy.',
  'reliability.scenario.breakpoint.step1': 'Bắt đầu ở mức tải cơ bản trong 15 giây',
  'reliability.scenario.breakpoint.step2': 'Còn đạt thì nhân đôi và chạy tiếp, tối đa 6 bậc',
  'reliability.scenario.breakpoint.step3': 'Ghi lại bậc cao nhất còn đạt',
  'reliability.scenario.breakpoint.impact':
    'Cố ý đẩy hệ thống đến mức quá tải, có thể kéo dài 90 giây.',
  'reliability.scenario.last-item-contention.name': 'Tranh món hàng cuối',
  'reliability.scenario.last-item-contention.description':
    'Nhiều người cùng đặt những món cuối cùng trong một lúc.',
  'reliability.scenario.last-item-contention.why':
    'Bán nhiều hơn số hàng có thật thì phải hủy đơn và xin lỗi khách.',
  'reliability.scenario.last-item-contention.step1': 'Tìm một sản phẩm còn ít hàng',
  'reliability.scenario.last-item-contention.step2': 'Tạo số người mua nhiều hơn số hàng 10 người',
  'reliability.scenario.last-item-contention.step3': 'Cho tất cả bấm đặt cùng lúc rồi đếm số đơn',
  'reliability.scenario.last-item-contention.impact':
    'Bán hết hàng của một sản phẩm thử và tạo đơn thử.',
  'reliability.scenario.duplicate-checkout.name': 'Bấm đặt hàng nhiều lần',
  'reliability.scenario.duplicate-checkout.description':
    'Một khách gửi cùng một đơn 10 lần cùng lúc.',
  'reliability.scenario.duplicate-checkout.why':
    'Khách bấm nhanh hoặc mạng chập chờn không được tạo ra nhiều đơn.',
  'reliability.scenario.duplicate-checkout.step1': 'Tạo một khách và giỏ hàng',
  'reliability.scenario.duplicate-checkout.step2': 'Gửi cùng một yêu cầu đặt hàng 10 lần cùng lúc',
  'reliability.scenario.duplicate-checkout.step3': 'Đếm số đơn khác nhau được tạo',
  'reliability.scenario.duplicate-checkout.impact': 'Tạo một khách thử và một đơn thử.',
  'reliability.scenario.duplicate-webhook.name': 'Thông báo thanh toán lặp lại',
  'reliability.scenario.duplicate-webhook.description':
    'Cổng thanh toán báo "đã trả tiền" 10 lần cho cùng một đơn.',
  'reliability.scenario.duplicate-webhook.why':
    'Cổng thanh toán có thể gửi lặp. Tiền chỉ được ghi nhận một lần.',
  'reliability.scenario.duplicate-webhook.step1': 'Tạo một đơn thử',
  'reliability.scenario.duplicate-webhook.step2': 'Gửi cùng một thông báo hợp lệ 10 lần cùng lúc',
  'reliability.scenario.duplicate-webhook.step3': 'So số tiền ghi nhận với tổng tiền của đơn',
  'reliability.scenario.duplicate-webhook.impact': 'Tạo một đơn thử đã thanh toán.',
  'reliability.scenario.memory-pressure.name': 'Gần hết bộ nhớ',
  'reliability.scenario.memory-pressure.description':
    'Bộ nhớ của các dịch vụ đã chọn bị lấp gần tới giới hạn.',
  'reliability.scenario.memory-pressure.why':
    'Gần hết bộ nhớ thì vẫn phải phục vụ được, không được chết.',
  'reliability.scenario.memory-pressure.step1':
    'Lấp bộ nhớ của các dịch vụ đã chọn tới mức đã chọn',
  'reliability.scenario.memory-pressure.step2': 'Gửi request xem hàng trong lúc đó',
  'reliability.scenario.memory-pressure.step3': 'Trả lại bộ nhớ rồi đo lại',
  'reliability.scenario.memory-pressure.impact':
    'Các dịch vụ đã chọn có thể chậm trong lúc bộ nhớ bị lấp.',
  'reliability.scenario.memory-exhaustion.name': 'Hết sạch bộ nhớ',
  'reliability.scenario.memory-exhaustion.description':
    'Các dịch vụ đã chọn đòi nhiều bộ nhớ hơn mức cho phép và bị hệ điều hành tắt.',
  'reliability.scenario.memory-exhaustion.why':
    'Khi bị tắt vì hết bộ nhớ, dịch vụ phải tự khởi động lại mà không cần ai can thiệp.',
  'reliability.scenario.memory-exhaustion.step1':
    'Cho các dịch vụ đã chọn chiếm quá giới hạn bộ nhớ',
  'reliability.scenario.memory-exhaustion.step2': 'Đợi hệ điều hành tắt các dịch vụ đó',
  'reliability.scenario.memory-exhaustion.step3': 'Đo thời gian đến khi xem hàng lại được',
  'reliability.scenario.memory-exhaustion.impact':
    'Các dịch vụ đã chọn dừng thật. Chức năng của chúng không dùng được đến khi chạy lại.',
  'reliability.scenario.cpu-saturation.name': 'Quá tải CPU',
  'reliability.scenario.cpu-saturation.description':
    'Vòng lặp bận chiếm CPU của các dịch vụ đã chọn trong khi khách vẫn xem hàng.',
  'reliability.scenario.cpu-saturation.why':
    'Cho biết khách còn được phục vụ khi CPU đầy hay không.',
  'reliability.scenario.cpu-saturation.step1':
    'Chiếm CPU của các dịch vụ đã chọn trong thời gian đã chọn',
  'reliability.scenario.cpu-saturation.step2': 'Gửi request xem hàng trong lúc đó',
  'reliability.scenario.cpu-saturation.step3': 'Dừng vòng lặp rồi đo lại',
  'reliability.scenario.cpu-saturation.impact':
    'Request do các dịch vụ đã chọn xử lý có thể chậm hoặc lỗi trong lúc chạy.',
  'reliability.scenario.zero-downtime-deploy.name': 'Phát hành không gián đoạn',
  'reliability.scenario.zero-downtime-deploy.description':
    'Thay bản mới trong khi khách đang truy cập.',
  'reliability.scenario.zero-downtime-deploy.why':
    'Khách không được nhận ra là hệ thống vừa cập nhật.',
  'reliability.scenario.zero-downtime-deploy.step1': 'Gửi request xem hàng liên tục',
  'reliability.scenario.zero-downtime-deploy.step2': 'Chạy lệnh phát hành bản mới',
  'reliability.scenario.zero-downtime-deploy.step3': 'Đếm request lỗi từ đầu đến cuối',
  'reliability.scenario.zero-downtime-deploy.impact': 'Thay toàn bộ bản đang chạy bằng bản mới.',
  'reliability.scenario.redeploy-under-pressure.name': 'Thay bản khi đang quá tải',
  'reliability.scenario.redeploy-under-pressure.description':
    'Thay dịch vụ danh mục đúng lúc CPU và bộ nhớ đang căng.',
  'reliability.scenario.redeploy-under-pressure.why':
    'Bản vá khẩn cấp thường phải phát hành đúng lúc hệ thống đang yếu.',
  'reliability.scenario.redeploy-under-pressure.step1': 'Làm căng CPU và chiếm thêm 120 MB bộ nhớ',
  'reliability.scenario.redeploy-under-pressure.step2': 'Tạo lại dịch vụ danh mục',
  'reliability.scenario.redeploy-under-pressure.step3':
    'Tính thời gian gián đoạn từ số request lỗi',
  'reliability.scenario.redeploy-under-pressure.impact':
    'Dịch vụ danh mục bị thay. Khách có thể gặp lỗi tối đa vài chục giây.',
  'reliability.scenario.graceful-shutdown.name': 'Tắt êm',
  'reliability.scenario.graceful-shutdown.description':
    'Khởi động lại dịch vụ khi còn 10 request đang xử lý dở.',
  'reliability.scenario.graceful-shutdown.why': 'Khách đang thao tác dở không được bị cắt ngang.',
  'reliability.scenario.graceful-shutdown.step1': 'Làm chậm danh mục để giữ 10 request đang chạy',
  'reliability.scenario.graceful-shutdown.step2':
    'Khởi động lại dịch vụ, cho tối đa 20 giây để làm nốt',
  'reliability.scenario.graceful-shutdown.step3': 'Đếm số request trả lời đủ',
  'reliability.scenario.graceful-shutdown.impact':
    'Dịch vụ danh mục khởi động lại, gián đoạn ngắn.',
  'reliability.scenario.cold-start.name': 'Khởi động từ đầu',
  'reliability.scenario.cold-start.description':
    'Khởi động lại dịch vụ danh mục và đo bao lâu thì dùng được.',
  'reliability.scenario.cold-start.why':
    'Thời gian này quyết định mỗi lần sự cố hoặc phát hành kéo dài bao lâu.',
  'reliability.scenario.cold-start.step1': 'Khởi động lại dịch vụ danh mục',
  'reliability.scenario.cold-start.step2': 'Đo thời gian đến khi trả lời đúng 5 lần liền',
  'reliability.scenario.cold-start.step3': 'Gửi một đợt tải ngắn để kiểm lại',
  'reliability.scenario.cold-start.impact': 'Dịch vụ danh mục khởi động lại, gián đoạn ngắn.',
  'reliability.scenario.migration-rerun.name': 'Chạy lại migration',
  'reliability.scenario.migration-rerun.description':
    'Áp dụng lại toàn bộ thay đổi cấu trúc database khi vẫn có khách.',
  'reliability.scenario.migration-rerun.why':
    'Phát hành bị ngắt giữa chừng thì phải chạy lại được mà không hỏng.',
  'reliability.scenario.migration-rerun.step1': 'Chạy lại toàn bộ migration',
  'reliability.scenario.migration-rerun.step2': 'Gửi request xem hàng trong lúc đó',
  'reliability.scenario.migration-rerun.step3': 'Kiểm tra lệnh kết thúc không lỗi',
  'reliability.scenario.migration-rerun.impact': 'Có thể khóa bảng trong thời gian ngắn.',
  'reliability.scenario.bad-release-rollback.name': 'Bản lỗi không được lên thay',
  'reliability.scenario.bad-release-rollback.description':
    'Phát hành một bản không bao giờ sẵn sàng.',
  'reliability.scenario.bad-release-rollback.why': 'Bản hỏng không được thay bản đang chạy tốt.',
  'reliability.scenario.bad-release-rollback.step1': 'Phát hành một bản không bao giờ sẵn sàng',
  'reliability.scenario.bad-release-rollback.step2': 'Kiểm tra khách vẫn dùng bản cũ',
  'reliability.scenario.bad-release-rollback.step3': 'Hoàn tác bản phát hành rồi kiểm lại',
  'reliability.scenario.bad-release-rollback.impact': 'Phát hành một bản cố ý bị lỗi.',
  'reliability.scenario.hpa-scale-out.name': 'Tự thêm và bớt bản sao',
  'reliability.scenario.hpa-scale-out.description': 'Khi tải cao, số bản sao phải tăng.',
  'reliability.scenario.hpa-scale-out.why': 'Hệ thống phải tự thêm sức khi đông khách.',
  'reliability.scenario.hpa-scale-out.step1': 'Đếm số bản sao đang sẵn sàng',
  'reliability.scenario.hpa-scale-out.step2': 'Gửi tải cao đến khi có thêm bản sao',
  'reliability.scenario.hpa-scale-out.step3': 'So lại số bản sao và đo request lỗi',
  'reliability.scenario.hpa-scale-out.impact': 'Tạo tải cao để hệ thống phải thêm bản sao.',
  'reliability.scenario.node-drain.name': 'Rút một máy chủ',
  'reliability.scenario.node-drain.description': 'Rút một máy chủ ra khỏi cụm, như khi bảo trì.',
  'reliability.scenario.node-drain.why': 'Bảo trì một máy không được làm khách gặp lỗi.',
  'reliability.scenario.node-drain.step1': 'Gửi request xem hàng liên tục',
  'reliability.scenario.node-drain.step2': 'Chuyển mọi bản sao khỏi một máy chủ',
  'reliability.scenario.node-drain.step3': 'Chờ các bản sao chạy lại trên máy khác',
  'reliability.scenario.node-drain.impact': 'Rút một máy chủ ra khỏi cụm.',
  'reliability.scenario.service-kill.name': 'Một dịch vụ bị sập',
  'reliability.scenario.service-kill.description':
    'Một bản của mỗi dịch vụ đã chọn bị giết trong khi khách đang xem hàng.',
  'reliability.scenario.service-kill.why':
    'Bản còn lại phải gánh thay, và bản đã chết phải chạy lại được.',
  'reliability.scenario.service-kill.step1': 'Giết một bản của mỗi dịch vụ đã chọn',
  'reliability.scenario.service-kill.step2': 'Gửi request xem hàng trong 5 giây khi bản đó đã chết',
  'reliability.scenario.service-kill.step3': 'Bật lại rồi đo thời gian phục hồi',
  'reliability.scenario.service-kill.impact':
    'Một bản của mỗi dịch vụ đã chọn dừng lại. Dịch vụ chỉ có một bản sẽ không dùng được đến khi chạy lại.',
  'reliability.scenario.process-crash-loop.name': 'Sập ba lần liên tiếp',
  'reliability.scenario.process-crash-loop.description': 'Các dịch vụ đã chọn tự sập ba lần liền.',
  'reliability.scenario.process-crash-loop.why':
    'Dậy được một lần chưa đủ. Lần nào sập cũng phải dậy.',
  'reliability.scenario.process-crash-loop.step1': 'Cho các dịch vụ đã chọn tự thoát',
  'reliability.scenario.process-crash-loop.step2': 'Đợi dậy rồi lặp lại, tổng cộng 3 lần',
  'reliability.scenario.process-crash-loop.step3': 'Lấy lần phục hồi chậm nhất để chấm',
  'reliability.scenario.process-crash-loop.impact':
    'Các dịch vụ đã chọn sập 3 lần và không dùng được trong lúc đó.',
  'reliability.scenario.database-outage.name': 'Mất database',
  'reliability.scenario.database-outage.description': 'Database PostgreSQL dừng rồi chạy lại.',
  'reliability.scenario.database-outage.why':
    'Gần như mọi thứ đều cần database. Cần biết hệ thống có tự nối lại không.',
  'reliability.scenario.database-outage.step1': 'Dừng PostgreSQL',
  'reliability.scenario.database-outage.step2':
    'Kiểm tra trang xem hàng báo lỗi rõ ràng thay vì treo',
  'reliability.scenario.database-outage.step3': 'Bật lại rồi đo thời gian phục hồi',
  'reliability.scenario.database-outage.impact':
    'Database dừng thật. Cả cửa hàng và trang quản trị ngừng dùng được, trang này có thể báo dữ liệu cũ.',
  'reliability.scenario.redis-outage.name': 'Mất Redis',
  'reliability.scenario.redis-outage.description':
    'Redis, nơi giữ phiên đăng nhập và giỏ hàng, dừng rồi chạy lại.',
  'reliability.scenario.redis-outage.why':
    'Đăng nhập và giỏ hàng phải báo lỗi rõ, còn xem hàng thì vẫn chạy.',
  'reliability.scenario.redis-outage.step1': 'Kiểm tra đăng nhập và giỏ hàng đang chạy',
  'reliability.scenario.redis-outage.step2': 'Dừng Redis và gửi request xem hàng trong 10 giây',
  'reliability.scenario.redis-outage.step3': 'Bật lại rồi đợi đăng nhập và giỏ hàng dùng được',
  'reliability.scenario.redis-outage.impact':
    'Khách không đăng nhập và không dùng được giỏ hàng trong lúc test.',
  'reliability.scenario.broker-outage.name': 'Mất hàng đợi sự kiện',
  'reliability.scenario.broker-outage.description':
    'Redpanda, nơi các dịch vụ gửi sự kiện cho nhau, dừng rồi chạy lại.',
  'reliability.scenario.broker-outage.why':
    'Khách vẫn phải đặt được hàng, và sự kiện phải được gửi bù sau đó.',
  'reliability.scenario.broker-outage.step1': 'Dừng Redpanda',
  'reliability.scenario.broker-outage.step2': 'Đặt một đơn và xem sự kiện có được giữ lại không',
  'reliability.scenario.broker-outage.step3': 'Bật lại rồi đợi sự kiện được gửi hết',
  'reliability.scenario.broker-outage.impact': 'Thông báo và ghi sổ bị trễ trong lúc test.',
  'reliability.scenario.mongo-outage.name': 'Mất MongoDB',
  'reliability.scenario.mongo-outage.description':
    'MongoDB, nơi giữ thông tin sản phẩm và lịch sử giao hàng, dừng rồi chạy lại.',
  'reliability.scenario.mongo-outage.why': 'Hệ thống phải tự nối lại sau khi MongoDB trở lại.',
  'reliability.scenario.mongo-outage.step1': 'Dừng MongoDB',
  'reliability.scenario.mongo-outage.step2': 'Kiểm tra trang xem hàng báo lỗi rõ ràng thay vì treo',
  'reliability.scenario.mongo-outage.step3': 'Bật lại rồi đo thời gian phục hồi',
  'reliability.scenario.mongo-outage.impact': 'Khách không xem được hàng trong lúc test.',
  'reliability.scenario.search-outage.name': 'Mất tìm kiếm',
  'reliability.scenario.search-outage.description': 'OpenSearch dừng rồi chạy lại.',
  'reliability.scenario.search-outage.why':
    'OpenSearch hỏng thì khách vẫn phải xem và tìm được hàng.',
  'reliability.scenario.search-outage.step1':
    'Dừng OpenSearch và gửi request xem hàng trong 10 giây',
  'reliability.scenario.search-outage.step2': 'Tìm một sản phẩm trong lúc OpenSearch dừng',
  'reliability.scenario.search-outage.step3': 'Bật lại và chờ OpenSearch phục vụ tìm kiếm',
  'reliability.scenario.search-outage.impact':
    'Tìm kiếm dùng đường dự phòng chậm hơn trong lúc test.',
  'reliability.scenario.payment-outage.name': 'Mất dịch vụ thanh toán',
  'reliability.scenario.payment-outage.description': 'Dịch vụ thanh toán dừng rồi chạy lại.',
  'reliability.scenario.payment-outage.why':
    'Khách vẫn phải xem được hàng, và đặt hàng phải dùng lại được sau đó.',
  'reliability.scenario.payment-outage.step1':
    'Dừng dịch vụ thanh toán và gửi request xem hàng trong 10 giây',
  'reliability.scenario.payment-outage.step2': 'Đặt một đơn, đơn này phải bị từ chối rõ ràng',
  'reliability.scenario.payment-outage.step3': 'Bật lại rồi đặt một đơn thử trong vòng 60 giây',
  'reliability.scenario.payment-outage.impact':
    'Khách không đặt hàng và thanh toán được trong lúc test.',
  'reliability.scenario.inventory-outage.name': 'Mất dịch vụ kho',
  'reliability.scenario.inventory-outage.description': 'Dịch vụ kho hàng dừng rồi chạy lại.',
  'reliability.scenario.inventory-outage.why':
    'Không giữ được hàng thì không đặt được đơn, nên phải phục hồi nhanh.',
  'reliability.scenario.inventory-outage.step1':
    'Dừng dịch vụ kho và gửi request xem hàng trong 10 giây',
  'reliability.scenario.inventory-outage.step2': 'Đặt một đơn, đơn này phải bị từ chối rõ ràng',
  'reliability.scenario.inventory-outage.step3': 'Bật lại rồi đặt một đơn thử trong vòng 60 giây',
  'reliability.scenario.inventory-outage.impact': 'Khách không đặt được hàng trong lúc test.',
  'reliability.scenario.slow-dependency.name': 'Một dịch vụ trả lời chậm',
  'reliability.scenario.slow-dependency.description': 'Dịch vụ danh mục trả lời chậm.',
  'reliability.scenario.slow-dependency.why': 'Một chỗ chậm không được kéo cả hệ thống chậm theo.',
  'reliability.scenario.slow-dependency.step1': 'Làm chậm danh mục theo độ trễ đã chọn',
  'reliability.scenario.slow-dependency.step2': 'Cùng lúc đo một đường khác không cần danh mục',
  'reliability.scenario.slow-dependency.step3': 'Bỏ độ chậm rồi kiểm lại',
  'reliability.scenario.slow-dependency.impact':
    'Trang xem hàng chậm thêm đúng độ trễ đã chọn trong thời gian ngắn.',
  'reliability.scenario.error-burst.name': 'Một nửa request bị lỗi',
  'reliability.scenario.error-burst.description': 'Dịch vụ danh mục trả lỗi cho một phần request.',
  'reliability.scenario.error-burst.why':
    'Khi nguyên nhân hết, hệ thống phải trở lại bình thường ngay.',
  'reliability.scenario.error-burst.step1': 'Cho danh mục trả lỗi theo tỷ lệ đã chọn',
  'reliability.scenario.error-burst.step2': 'Gửi request xem hàng trong 10 giây',
  'reliability.scenario.error-burst.step3': 'Tắt lỗi rồi đo thời gian phục hồi',
  'reliability.scenario.error-burst.impact':
    'Một phần request xem hàng theo tỷ lệ đã chọn bị lỗi trong thời gian ngắn.',
  'reliability.scenario.backup-restore.name': 'Sao lưu và khôi phục',
  'reliability.scenario.backup-restore.description':
    'Sao lưu database, khôi phục sang một database mới rồi so hai bên.',
  'reliability.scenario.backup-restore.why': 'Bản sao lưu chỉ có giá trị khi khôi phục được.',
  'reliability.scenario.backup-restore.step1': 'Sao lưu toàn bộ database',
  'reliability.scenario.backup-restore.step2': 'Khôi phục sang database tạm',
  'reliability.scenario.backup-restore.step3': 'So số dòng rồi xóa database tạm',
  'reliability.scenario.backup-restore.impact':
    'Đọc toàn bộ database một lần, không sửa dữ liệu gốc. Bài chỉ so số dòng, không so nội dung từng dòng.',
  'reliability.scenario.forged-webhook.name': 'Giả mạo thông báo thanh toán',
  'reliability.scenario.forged-webhook.description':
    'Kẻ gian gửi thông báo "đã trả tiền" với chữ ký sai.',
  'reliability.scenario.forged-webhook.why':
    'Nếu được chấp nhận, kẻ gian lấy hàng mà không trả tiền.',
  'reliability.scenario.forged-webhook.step1': 'Tạo một đơn thử',
  'reliability.scenario.forged-webhook.step2': 'Gửi 10 thông báo thanh toán sai chữ ký',
  'reliability.scenario.forged-webhook.step3':
    'Kiểm tra tất cả bị từ chối và đơn vẫn chưa thanh toán',
  'reliability.scenario.forged-webhook.impact': 'Tạo một đơn thử chưa thanh toán.',
  'reliability.scenario.forged-tokens.name': 'Token giả vào trang quản trị',
  'reliability.scenario.forged-tokens.description':
    'Gọi vào danh sách đơn của quản trị bằng 20 token giả.',
  'reliability.scenario.forged-tokens.why': 'Người ngoài không được đọc đơn hàng của khách.',
  'reliability.scenario.forged-tokens.step1': 'Tạo 20 token giả',
  'reliability.scenario.forged-tokens.step2': 'Gọi danh sách đơn của quản trị cùng lúc',
  'reliability.scenario.forged-tokens.step3': 'Đếm số lần bị từ chối',
  'reliability.scenario.forged-tokens.impact': 'Không tắt gì.',
  'reliability.scenario.oversized-body.name': 'Request quá lớn',
  'reliability.scenario.oversized-body.description': 'Gửi một request đăng nhập nặng 5 MB.',
  'reliability.scenario.oversized-body.why':
    'Request quá lớn phải bị chặn sớm để không tốn tài nguyên.',
  'reliability.scenario.oversized-body.step1': 'Gửi nội dung 5 MB vào đường đăng nhập',
  'reliability.scenario.oversized-body.step2': 'Kiểm tra mã trả lời',
  'reliability.scenario.oversized-body.step3':
    'Gửi request xem hàng để chắc hệ thống không bị ảnh hưởng',
  'reliability.scenario.oversized-body.impact': 'Không tắt gì.',
  'reliability.scenario.slow-clients.name': 'Client cố tình gửi chậm',
  'reliability.scenario.slow-clients.description':
    '100 client mở kết nối nhưng không gửi hết request.',
  'reliability.scenario.slow-clients.why':
    'Giữ kết nối mãi là cách rẻ nhất để chiếm hết chỗ của khách thật.',
  'reliability.scenario.slow-clients.step1': 'Mở 100 kết nối và gửi dở dang',
  'reliability.scenario.slow-clients.step2': 'Gửi request xem hàng bình thường trong 5 giây',
  'reliability.scenario.slow-clients.step3': 'Đếm số kết nối treo bị ngắt trong 15 giây',
  'reliability.scenario.slow-clients.impact': 'Chiếm 100 kết nối trong tối đa 15 giây.',
  'reliability.scenario.workload-image-burst.name': 'Dồn tải xử lý ảnh ở worker riêng',
  'reliability.scenario.workload-image-burst.description':
    'Gửi loạt tác vụ resize ảnh PNG giả lập vào dịch vụ workload-lab tách biệt trong khi khách vẫn xem hàng.',
  'reliability.scenario.workload-image-burst.why':
    'Chứng minh tác vụ nặng chạy ở worker riêng không làm chậm hoặc lỗi luồng xem hàng của khách.',
  'reliability.scenario.workload-image-burst.step1':
    'Gửi 8 tác vụ resize ảnh PNG vào workload-lab tách biệt',
  'reliability.scenario.workload-image-burst.step2':
    'Đồng thời gửi request xem danh mục sản phẩm bình thường',
  'reliability.scenario.workload-image-burst.step3':
    'Chờ mọi tác vụ hoàn tất rồi kiểm tra độ trễ và lỗi của luồng xem hàng',
  'reliability.scenario.workload-image-burst.impact':
    'Chỉ tiêu thụ CPU và RAM trong deployment workload-lab cô lập (chỉ dev/staging).',
  'reliability.scenario.workload-queue-backpressure.name': 'Quá tải hàng đợi (backpressure)',
  'reliability.scenario.workload-queue-backpressure.description':
    'Đẩy số lượng tác vụ nặng vượt quá sức chứa hàng đợi của workload-lab trong khi khách vẫn xem hàng.',
  'reliability.scenario.workload-queue-backpressure.why':
    'Khi hàng đợi đầy, hệ thống phải từ chối rõ ràng bằng mã 503 thay vì sập 500 hoặc kéo chậm cửa hàng.',
  'reliability.scenario.workload-queue-backpressure.step1':
    'Gửi nhiều tác vụ tổng hợp dữ liệu hơn dung lượng hàng đợi',
  'reliability.scenario.workload-queue-backpressure.step2':
    'Kiểm tra các tác vụ dư trả về 503 thay vì lỗi 500',
  'reliability.scenario.workload-queue-backpressure.step3':
    'Chờ hàng đợi xả về 0 trong khi luồng xem hàng vẫn ổn định',
  'reliability.scenario.workload-queue-backpressure.impact':
    'Chỉ làm đầy hàng đợi cô lập trong workload-lab (chỉ dev/staging).',
} as const
