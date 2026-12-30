export const reliabilityChecksEn = {
  'reliability.check.errorRate.label': 'Failed requests',
  'reliability.check.errorRate.meaning':
    'Out of 100 requests sent, how many did not get a successful answer.',
  'reliability.check.errorRate.fail': 'Some customers see an error page in this situation.',
  'reliability.check.p95Latency.label': 'p95 latency',
  'reliability.check.p95Latency.meaning':
    '95% of successful requests were answered faster than this. The other 5% were slower.',
  'reliability.check.p95Latency.fail': 'Pages still answer, but many customers wait a long time.',
  'reliability.check.sustainedRps.label': 'Highest load that passed',
  'reliability.check.sustainedRps.meaning':
    'The most requests per second with errors and latency still within limits.',
  'reliability.check.sustainedRps.fail': 'The system cannot hold even the base load.',
  'reliability.check.sustainedRps.need': 'at least the base rate',
  'reliability.check.noOversell.label': 'Orders placed',
  'reliability.check.noOversell.meaning':
    'Must equal the units that were left, no more and no fewer.',
  'reliability.check.noOversell.fail':
    'More means overselling. Fewer means customers could not buy stock you had.',
  'reliability.check.noOversell.need': 'exactly the units left',
  'reliability.check.noServerErrors.label': 'Server errors',
  'reliability.check.noServerErrors.meaning':
    'Refusing for no stock or no permission is fine. A server error or lost connection is not.',
  'reliability.check.noServerErrors.fail': 'The server broke instead of refusing clearly.',
  'reliability.check.noServerErrors.need': 'no errors',
  'reliability.check.oneOrder.label': 'Orders created',
  'reliability.check.oneOrder.meaning':
    'Ten submissions of the same order must create exactly one order.',
  'reliability.check.oneOrder.fail':
    'Repeated clicks can create duplicate orders, or no order at all.',
  'reliability.check.oneOrder.need': 'exactly 1 order',
  'reliability.check.capturedOnce.label': 'Amount recorded',
  'reliability.check.capturedOnce.meaning':
    'Must equal the order total, even though the notice arrived ten times.',
  'reliability.check.capturedOnce.fail': 'The recorded amount does not match the order.',
  'reliability.check.capturedOnce.need': 'exactly the order total',
  'reliability.check.allAcknowledged.label': 'Notices refused',
  'reliability.check.allAcknowledged.meaning':
    'A valid notice that is repeated must still be acknowledged.',
  'reliability.check.allAcknowledged.fail':
    'The gateway was refused although its notice was valid.',
  'reliability.check.allAcknowledged.need': 'none refused',
  'reliability.check.zeroFailedRequests.label': 'Failed requests during the release',
  'reliability.check.zeroFailedRequests.meaning':
    'Counts every failed request from before to after the new version.',
  'reliability.check.zeroFailedRequests.fail': 'Some customers saw errors during the release.',
  'reliability.check.zeroFailedRequests.need': 'no failed requests',
  'reliability.check.recovers.label': 'Recovery time',
  'reliability.check.recovers.meaning':
    'Measured from the restart until the system answers correctly again.',
  'reliability.check.recovers.fail':
    'The system does not come back in time and needs someone to step in.',
  'reliability.check.healthyAfterwards.label': 'Failed requests after recovery',
  'reliability.check.healthyAfterwards.meaning':
    'A short burst of traffic after the incident. No request may fail.',
  'reliability.check.healthyAfterwards.fail':
    'The system looks recovered but still fails now and then.',
  'reliability.check.healthyAfterwards.need': 'no failed requests',
  'reliability.check.noRestart.label': 'Service was not restarted',
  'reliability.check.noRestart.meaning':
    'Compares the start time of the service before and after the test.',
  'reliability.check.noRestart.fail': 'The service died and came back instead of coping.',
  'reliability.check.noRestart.need': 'same process',
  'reliability.check.killedAndRestarted.label': 'Service was killed and came back',
  'reliability.check.killedAndRestarted.meaning':
    'A new process must be seen, otherwise the fault never happened.',
  'reliability.check.killedAndRestarted.fail':
    'The service was not killed, or was killed and did not come back.',
  'reliability.check.killedAndRestarted.need': 'a new process',
  'reliability.check.processRestarted.label': 'Service was restarted',
  'reliability.check.processRestarted.meaning':
    'A new process must be seen to be sure the service really stopped.',
  'reliability.check.processRestarted.fail':
    'No restart was observed, so the recovery result proves nothing yet.',
  'reliability.check.processRestarted.need': 'a new process',
  'reliability.check.restartsEveryTime.label': 'Times it came back',
  'reliability.check.restartsEveryTime.meaning':
    'The service is crashed 3 times and must come back 3 times.',
  'reliability.check.restartsEveryTime.fail': 'At least once the service stayed down.',
  'reliability.check.restartsEveryTime.need': '3 times',
  'reliability.check.faultReachedTraffic.label': 'The fault really happened',
  'reliability.check.faultReachedTraffic.meaning':
    'The simulated fault must reach the measured traffic, otherwise nothing was tested.',
  'reliability.check.faultReachedTraffic.fail':
    'The simulated fault did not reach the traffic. Do not rely on this result.',
  'reliability.check.faultReachedTraffic.need': 'at least 1 failed request',
  'reliability.check.browsingUnaffected.label': 'Failed browsing requests',
  'reliability.check.browsingUnaffected.meaning':
    'While this part is down, customers must still see the catalog.',
  'reliability.check.browsingUnaffected.fail':
    'A secondary part failed and customers could not browse.',
  'reliability.check.browsingUnaffected.need': 'no failed requests',
  'reliability.check.checkoutRecovers.label': 'Ordering works again',
  'reliability.check.checkoutRecovers.meaning':
    'After the restart, a test order must succeed within 60 seconds.',
  'reliability.check.checkoutRecovers.fail':
    'The service is back but customers still cannot order.',
  'reliability.check.checkoutRecovers.need': 'order accepted',
  'reliability.check.readsAnswer503.label': 'Browsing fails clearly',
  'reliability.check.readsAnswer503.meaning':
    'While the data store is down, browsing must quickly answer 503 (unavailable) instead of hanging.',
  'reliability.check.readsAnswer503.fail':
    'Customers wait on a page that never loads, or get an unclear error.',
  'reliability.check.readsAnswer503.need': 'code 503',
  'reliability.check.searchFallsBack.label': 'Search still works',
  'reliability.check.searchFallsBack.meaning':
    'With OpenSearch down, search must still answer from MongoDB.',
  'reliability.check.searchFallsBack.fail': 'Customers cannot search while OpenSearch is down.',
  'reliability.check.searchFallsBack.need': 'results from MongoDB',
  'reliability.check.searchReturns.label': 'Search returns to OpenSearch',
  'reliability.check.searchReturns.meaning':
    'After the restart, search must be served by OpenSearch again within 60 seconds.',
  'reliability.check.searchReturns.fail':
    'Search stays on the slower fallback although OpenSearch is back.',
  'reliability.check.searchReturns.need': 'back within 60 s',
  'reliability.check.checkoutRefused.label': 'Ordering fails clearly',
  'reliability.check.checkoutRefused.meaning':
    'While this service is down, an order must be refused with 503 (unavailable).',
  'reliability.check.checkoutRefused.fail':
    'Ordering hangs, or gives an answer that does not match what happened.',
  'reliability.check.checkoutRefused.need': 'code 503',
  'reliability.check.readsReportUnknownStock.label': 'Stock is shown as unknown',
  'reliability.check.readsReportUnknownStock.meaning':
    'With inventory down, products must still be listed, with their stock marked as unknown.',
  'reliability.check.readsReportUnknownStock.fail':
    'Customers cannot browse, or see stock that nobody checked.',
  'reliability.check.readsReportUnknownStock.need': 'products listed, stock unknown',
  'reliability.check.otherServiceStaysFast.label': 'Other traffic stays fast',
  'reliability.check.otherServiceStaysFast.meaning':
    'Measures a route that does not need the slow service.',
  'reliability.check.otherServiceStaysFast.fail':
    'One slow service also slowed down unrelated parts.',
  'reliability.check.otherServiceStaysFast.need': 'no failed requests, p95 within 500 ms',
  'reliability.check.otherInstancesTakeOver.label': 'The other instance takes over',
  'reliability.check.otherInstancesTakeOver.meaning':
    'Counts failed requests while one instance is down and the others keep serving.',
  'reliability.check.otherInstancesTakeOver.fail':
    'Customers saw errors although another instance was running.',
  'reliability.check.otherInstancesTakeOver.need': 'no failed requests',
  'reliability.check.orderStillUnpaid.label': 'The order is still unpaid',
  'reliability.check.orderStillUnpaid.meaning':
    'Reads the test order again after the forged notices.',
  'reliability.check.orderStillUnpaid.fail':
    'A forged notice changed the payment state of an order.',
  'reliability.check.orderStillUnpaid.need': 'unchanged',
  'reliability.check.scaledOut.label': 'Instances were added',
  'reliability.check.scaledOut.meaning': 'Under load, more instances must be ready than before.',
  'reliability.check.scaledOut.fail': 'The system does not add capacity when it gets busy.',
  'reliability.check.scaledOut.need': 'more than before',
  'reliability.check.drainCompletes.label': 'The machine was emptied',
  'reliability.check.drainCompletes.meaning':
    'Moving everything off the machine must end without an error.',
  'reliability.check.drainCompletes.fail':
    'Maintenance gets stuck because something cannot be moved.',
  'reliability.check.drainCompletes.need': 'ends without an error',
  'reliability.check.podsRescheduled.label': 'Instances moved to another machine',
  'reliability.check.podsRescheduled.meaning':
    'Every service must have 2 ready instances again within 180 seconds.',
  'reliability.check.podsRescheduled.fail':
    'The system keeps running with less capacity than planned.',
  'reliability.check.podsRescheduled.need': '2 of each within 180 s',
  'reliability.check.previousVersionKeptServing.label': 'The old version kept serving',
  'reliability.check.previousVersionKeptServing.meaning':
    'Counts failed requests while the broken version is being released.',
  'reliability.check.previousVersionKeptServing.fail':
    'Customers saw errors because of the broken version.',
  'reliability.check.previousVersionKeptServing.need': 'no failed requests',
  'reliability.check.rolloutUndoRestoresTemplate.label': 'The release was undone',
  'reliability.check.rolloutUndoRestoresTemplate.meaning':
    'After undoing, the settings must be the same as before the broken version.',
  'reliability.check.rolloutUndoRestoresTemplate.fail':
    'The system does not run the version it ran before.',
  'reliability.check.rolloutUndoRestoresTemplate.need': 'same as before',
  'reliability.check.previousImagesRunning.label': 'Every service runs the old version',
  'reliability.check.previousImagesRunning.meaning':
    'After the failed release, every service must be back on the version it ran before.',
  'reliability.check.previousImagesRunning.fail': 'Some services stayed on the broken version.',
  'reliability.check.previousImagesRunning.need': 'the version from before',
  'reliability.check.releaseRecordUnchanged.label': 'The release record is right',
  'reliability.check.releaseRecordUnchanged.meaning':
    'The recorded version must still be the one that works.',
  'reliability.check.releaseRecordUnchanged.fail':
    'A later rollback would go to the wrong version.',
  'reliability.check.releaseRecordUnchanged.need': 'the version from before',
  'reliability.check.rollbackScriptRestoresPrevious.label': 'Rollback works',
  'reliability.check.rollbackScriptRestoresPrevious.meaning':
    'Going back by hand must bring back the release before the current one.',
  'reliability.check.rollbackScriptRestoresPrevious.fail':
    'There is no working way back when a release goes wrong.',
  'reliability.check.rollbackScriptRestoresPrevious.need': 'the release before',
  'reliability.check.secondRollbackReturns.label': 'Going forward again works',
  'reliability.check.secondRollbackReturns.meaning':
    'A second rollback must return to the release that was running.',
  'reliability.check.secondRollbackReturns.fail':
    'After a rollback the current release cannot be brought back.',
  'reliability.check.secondRollbackReturns.need': 'the current release',
  'reliability.check.signInFailsClosed.label': 'Sign-in fails clearly',
  'reliability.check.signInFailsClosed.meaning':
    'With Redis down, sign-in must answer 503 (unavailable) instead of hanging or letting people in.',
  'reliability.check.signInFailsClosed.fail':
    'Sign-in behaved differently from what is expected with Redis down.',
  'reliability.check.signInFailsClosed.need': 'code 503',
  'reliability.check.cartFailsClosed.label': 'Cart fails clearly',
  'reliability.check.cartFailsClosed.meaning':
    'With Redis down, the cart must answer 503 (unavailable) instead of showing an empty or wrong cart.',
  'reliability.check.cartFailsClosed.fail':
    'The cart behaved differently from what is expected with Redis down.',
  'reliability.check.cartFailsClosed.need': 'code 503',
  'reliability.check.checkoutAccepted.label': 'Ordering still works',
  'reliability.check.checkoutAccepted.meaning':
    'While the event broker is down, new orders must still be accepted.',
  'reliability.check.checkoutAccepted.fail':
    'Customers cannot order when the event broker is down.',
  'reliability.check.checkoutAccepted.need': 'order accepted',
  'reliability.check.backlogGrows.label': 'Events are kept',
  'reliability.check.backlogGrows.meaning':
    'The number of waiting events must grow, which means they are stored to be sent later.',
  'reliability.check.backlogGrows.fail': 'No event was seen being kept while the broker was down.',
  'reliability.check.backlogGrows.need': 'more than before',
  'reliability.check.backlogDrains.label': 'Kept events are sent',
  'reliability.check.backlogDrains.meaning':
    'After the restart, the number of waiting events must return to 0.',
  'reliability.check.backlogDrains.fail':
    'Events are still stuck and other services have not received them.',
  'reliability.check.backlogDrains.need': '0 within 60 s',
  'reliability.check.inFlightCompleted.label': 'Requests in flight completed',
  'reliability.check.inFlightCompleted.meaning':
    'All 10 requests running at the time of the restart must be answered.',
  'reliability.check.inFlightCompleted.fail': 'Customers are cut off on every restart.',
  'reliability.check.inFlightCompleted.need': '10 of 10',
  'reliability.check.downtime.label': 'Estimated downtime',
  'reliability.check.downtime.meaning': 'Failed requests divided by the requests sent per second.',
  'reliability.check.downtime.fail':
    'Replacing the version interrupts customers for longer than accepted.',
  'reliability.check.migrationsRerun.label': 'Migrations ran again',
  'reliability.check.migrationsRerun.meaning':
    'Applying every database change again must end without an error.',
  'reliability.check.migrationsRerun.fail': 'The rerun failed, so a later release could get stuck.',
  'reliability.check.migrationsRerun.need': 'ends without an error',
  'reliability.check.rowCountsMatch.label': 'Row counts match',
  'reliability.check.rowCountsMatch.meaning':
    'Compares the number of rows of every table between the original and the copy.',
  'reliability.check.rowCountsMatch.fail': 'The restored copy has missing or extra data.',
  'reliability.check.rowCountsMatch.need': 'every table equal',
  'reliability.check.forgeryRejected.label': 'Forged notices refused',
  'reliability.check.forgeryRejected.meaning':
    'Every notice with a wrong signature must be refused with code 401.',
  'reliability.check.forgeryRejected.fail': 'An attacker could report a payment without paying.',
  'reliability.check.forgeryRejected.need': 'all refused with code 401',
  'reliability.check.allRefused.label': 'Forged tokens refused',
  'reliability.check.allRefused.meaning': 'All 20 forged tokens must be refused.',
  'reliability.check.allRefused.fail': 'At least one forged request was not refused properly.',
  'reliability.check.allRefused.need': '20 of 20',
  'reliability.check.rejected.label': 'Answer code',
  'reliability.check.rejected.meaning': 'The server must answer 413 (content too large).',
  'reliability.check.rejected.fail': 'The oversized request was not stopped properly.',
  'reliability.check.rejected.need': 'code 413',
  'reliability.check.stalledConnectionsClosed.label': 'Stalled connections closed',
  'reliability.check.stalledConnectionsClosed.meaning':
    '100 connections left unfinished must be closed within 15 seconds.',
  'reliability.check.stalledConnectionsClosed.fail':
    'An attacker can hold connections open and take the place of customers.',
  'reliability.check.stalledConnectionsClosed.need': '100 within 15 s',
  'reliability.metric.requests': 'Requests sent',
  'reliability.metric.failures': 'Failed requests',
  'reliability.metric.errorRatePct': 'Failed requests (%)',
  'reliability.metric.rps': 'Requests per second, average',
  'reliability.metric.p95Ms': 'p95 latency (ms)',
  'reliability.metric.p99Ms': 'p99 latency (ms)',
  'reliability.metric.highestPassingRps': 'Highest load that passed (requests/s)',
  'reliability.metric.recoverySeconds': 'Recovery time (s)',
  'reliability.metric.failuresDuringOutage': 'Failed requests during the outage',
  'reliability.metric.failuresDuringRestart': 'Failed requests during the restart',
  'reliability.metric.failuresDuringFault': 'Failed requests during the fault',
  'reliability.metric.buyers': 'Buyers at once',
  'reliability.metric.sold': 'Orders placed',
  'reliability.metric.stock': 'Units at the start',
  'reliability.metric.attempts': 'Attempts',
  'reliability.metric.distinctOrders': 'Different orders',
  'reliability.metric.deliveries': 'Notices sent',
  'reliability.metric.rejected': 'Notices refused',
  'reliability.metric.accepted': 'Notices accepted',
  'reliability.metric.refused': 'Requests refused',
  'reliability.metric.restarts': 'Restarts',
  'reliability.metric.slowP95Ms': 'p95 latency of the slow service (ms)',
  'reliability.metric.bystanderP95Ms': 'p95 latency of other traffic (ms)',
  'reliability.metric.tables': 'Tables compared',
  'reliability.metric.rows': 'Rows compared',
  'reliability.metric.peakCpuPct': 'Highest CPU use (%)',
  'reliability.metric.replicasBefore': 'Instances before',
  'reliability.metric.replicasAfter': 'Instances after',
  'reliability.metric.stuckPods': 'Instances of the broken version',
  'reliability.metric.podsEvicted': 'Instances moved',
  'reliability.metric.inFlight': 'Requests in flight',
  'reliability.metric.completed': 'Requests completed',
  'reliability.metric.readySeconds': 'Time until ready (s)',
  'reliability.metric.estimatedDowntimeSeconds': 'Estimated downtime (s)',
  'reliability.metric.backupAndRestoreSeconds': 'Backup and restore time (s)',
  'reliability.metric.bytes': 'Request size (bytes)',
  'reliability.metric.stalledConnections': 'Stalled connections',
  'reliability.metric.closedByServer': 'Connections closed by the server',
  'reliability.metric.backlogPeakRows': 'Most events waiting',
  'reliability.metric.drainSeconds': 'Time to send every event (s)',
  'reliability.check.targetsStressed.label': 'Chosen instances under stress',
  'reliability.check.targetsStressed.meaning':
    'Every instance of the chosen services must measurably reach the CPU or memory stress.',
  'reliability.check.targetsStressed.fail':
    'The stress did not reach every instance, so this run does not prove much.',
  'reliability.check.targetsStressed.need': 'every chosen instance',
  'reliability.metric.rateLimited': 'Requests refused by the rate limit',
  'reliability.metric.instance.cpuCores': 'CPU cores used: {name} ({instance})',
  'reliability.metric.instance.memoryPct': 'Memory used, % of limit: {name} ({instance})',
  'reliability.check.workloadCompleted.label': 'Heavy jobs completed',
  'reliability.check.workloadCompleted.meaning':
    'At least one submitted image job must finish in the isolated worker.',
  'reliability.check.workloadCompleted.fail': 'No job completed in the workload lab.',
  'reliability.check.workloadCompleted.need': 'at least 1 job',
  'reliability.check.backpressureTriggered.label': 'Excess jobs refused with 503',
  'reliability.check.backpressureTriggered.meaning':
    'When the bounded queue is full, extra submissions must be rejected cleanly with 503.',
  'reliability.check.backpressureTriggered.fail':
    'The queue did not shed load cleanly with 503 responses.',
  'reliability.check.backpressureTriggered.need': 'at least 1 x 503',
  'reliability.check.queueDrains.label': 'Queue drained afterwards',
  'reliability.check.queueDrains.meaning':
    'Queued and active jobs must return to 0 within 60 seconds after the burst.',
  'reliability.check.queueDrains.fail': 'Jobs remained stuck in the queue after the burst.',
  'reliability.check.queueDrains.need': '0 remaining within 60 s',
  'reliability.metric.workloadCompleted': 'Heavy jobs completed',
  'reliability.metric.workloadRemaining': 'Jobs still waiting or running',
  'reliability.metric.labServerErrors': 'Workload-lab 5xx errors',
  'reliability.metric.submitted': 'Jobs submitted',
  'reliability.metric.rejected503': 'Jobs refused with 503',
  'reliability.metric.queueRemaining': 'Queue jobs remaining',
} as const

export const reliabilityChecksVi = {
  'reliability.check.errorRate.label': 'Tỷ lệ request lỗi',
  'reliability.check.errorRate.meaning':
    'Trong 100 request gửi đi, có bao nhiêu request không nhận được câu trả lời thành công.',
  'reliability.check.errorRate.fail': 'Một phần khách gặp trang lỗi khi hệ thống ở tình huống này.',
  'reliability.check.p95Latency.label': 'Độ trễ p95',
  'reliability.check.p95Latency.meaning':
    '95% request thành công trả lời nhanh hơn con số này. 5% còn lại chậm hơn.',
  'reliability.check.p95Latency.fail': 'Trang vẫn trả lời nhưng nhiều khách phải chờ lâu.',
  'reliability.check.sustainedRps.label': 'Mức tải cao nhất còn đạt',
  'reliability.check.sustainedRps.meaning':
    'Số request mỗi giây lớn nhất mà tỷ lệ lỗi và độ trễ vẫn trong giới hạn.',
  'reliability.check.sustainedRps.fail': 'Hệ thống không giữ được cả mức tải cơ bản.',
  'reliability.check.sustainedRps.need': 'ít nhất bằng mức tải cơ bản',
  'reliability.check.noOversell.label': 'Số đơn đặt được',
  'reliability.check.noOversell.meaning': 'Phải bằng đúng số hàng còn lại, không hơn và không kém.',
  'reliability.check.noOversell.fail':
    'Nhiều hơn là bán lố. Ít hơn là còn hàng mà khách không mua được.',
  'reliability.check.noOversell.need': 'bằng đúng số hàng còn lại',
  'reliability.check.noServerErrors.label': 'Lỗi phía máy chủ',
  'reliability.check.noServerErrors.meaning':
    'Bị từ chối vì hết hàng hoặc sai quyền thì được. Lỗi máy chủ hoặc mất kết nối thì không.',
  'reliability.check.noServerErrors.fail': 'Máy chủ xử lý hỏng thay vì từ chối rõ ràng.',
  'reliability.check.noServerErrors.need': 'không có lỗi nào',
  'reliability.check.oneOrder.label': 'Số đơn được tạo',
  'reliability.check.oneOrder.meaning': 'Mười lần bấm đặt cùng một đơn phải cho ra đúng một đơn.',
  'reliability.check.oneOrder.fail':
    'Khách bấm lại hoặc mạng chập chờn sẽ tạo đơn trùng, hoặc không tạo được đơn nào.',
  'reliability.check.oneOrder.need': 'đúng 1 đơn',
  'reliability.check.capturedOnce.label': 'Số tiền ghi nhận',
  'reliability.check.capturedOnce.meaning':
    'Phải bằng đúng tổng tiền của đơn, dù thông báo đến mười lần.',
  'reliability.check.capturedOnce.fail': 'Số tiền ghi nhận lệch với đơn hàng.',
  'reliability.check.capturedOnce.need': 'bằng đúng tổng tiền của đơn',
  'reliability.check.allAcknowledged.label': 'Thông báo bị từ chối',
  'reliability.check.allAcknowledged.meaning':
    'Thông báo hợp lệ gửi lặp vẫn phải được trả lời là đã nhận.',
  'reliability.check.allAcknowledged.fail': 'Cổng thanh toán bị từ chối dù thông báo hợp lệ.',
  'reliability.check.allAcknowledged.need': 'không thông báo nào bị từ chối',
  'reliability.check.zeroFailedRequests.label': 'Request lỗi trong lúc phát hành',
  'reliability.check.zeroFailedRequests.meaning':
    'Đếm mọi request lỗi từ trước đến sau khi thay bản mới.',
  'reliability.check.zeroFailedRequests.fail': 'Có khách gặp lỗi đúng lúc phát hành.',
  'reliability.check.zeroFailedRequests.need': 'không có request lỗi',
  'reliability.check.recovers.label': 'Thời gian phục hồi',
  'reliability.check.recovers.meaning':
    'Tính từ lúc bật lại đến khi hệ thống trả lời đúng trở lại.',
  'reliability.check.recovers.fail': 'Hệ thống không tự trở lại kịp và cần người xử lý.',
  'reliability.check.healthyAfterwards.label': 'Request lỗi sau khi phục hồi',
  'reliability.check.healthyAfterwards.meaning':
    'Gửi lại một đợt tải ngắn sau sự cố. Không request nào được lỗi.',
  'reliability.check.healthyAfterwards.fail':
    'Hệ thống trông như đã dậy nhưng vẫn còn lỗi rải rác.',
  'reliability.check.healthyAfterwards.need': 'không có request lỗi',
  'reliability.check.noRestart.label': 'Dịch vụ không bị khởi động lại',
  'reliability.check.noRestart.meaning':
    'So thời điểm khởi động của dịch vụ trước và sau bài test.',
  'reliability.check.noRestart.fail': 'Dịch vụ đã chết rồi dậy lại, thay vì chịu được áp lực.',
  'reliability.check.noRestart.need': 'vẫn là tiến trình cũ',
  'reliability.check.killedAndRestarted.label': 'Dịch vụ đã chết và tự dậy',
  'reliability.check.killedAndRestarted.meaning':
    'Phải thấy một tiến trình mới, nếu không thì sự cố chưa xảy ra và bài chưa chứng minh được gì.',
  'reliability.check.killedAndRestarted.fail': 'Dịch vụ không bị giết, hoặc bị giết mà không dậy.',
  'reliability.check.killedAndRestarted.need': 'có tiến trình mới',
  'reliability.check.processRestarted.label': 'Dịch vụ đã khởi động lại',
  'reliability.check.processRestarted.meaning':
    'Phải thấy một tiến trình mới để chắc rằng dịch vụ đã thật sự bị tắt.',
  'reliability.check.processRestarted.fail':
    'Bài chưa quan sát được lần khởi động lại, nên kết quả phục hồi chưa có giá trị.',
  'reliability.check.processRestarted.need': 'có tiến trình mới',
  'reliability.check.restartsEveryTime.label': 'Số lần tự dậy',
  'reliability.check.restartsEveryTime.meaning':
    'Dịch vụ bị cho sập 3 lần thì phải tự dậy đủ 3 lần.',
  'reliability.check.restartsEveryTime.fail': 'Có lần sập mà dịch vụ nằm luôn.',
  'reliability.check.restartsEveryTime.need': 'đủ 3 lần',
  'reliability.check.faultReachedTraffic.label': 'Sự cố đã xảy ra thật',
  'reliability.check.faultReachedTraffic.meaning':
    'Lỗi giả lập phải tác động vào luồng đang đo, nếu không thì bài chưa kiểm được gì.',
  'reliability.check.faultReachedTraffic.fail':
    'Lỗi giả lập chưa tác động vào luồng cần test. Kết quả bài này chưa dùng được.',
  'reliability.check.faultReachedTraffic.need': 'có ít nhất 1 request lỗi',
  'reliability.check.browsingUnaffected.label': 'Request xem hàng bị lỗi',
  'reliability.check.browsingUnaffected.meaning':
    'Trong lúc thành phần này dừng, khách vẫn phải xem được danh mục.',
  'reliability.check.browsingUnaffected.fail':
    'Hỏng một thành phần phụ mà khách không xem được hàng.',
  'reliability.check.browsingUnaffected.need': 'không có request lỗi',
  'reliability.check.checkoutRecovers.label': 'Đặt hàng lại được',
  'reliability.check.checkoutRecovers.meaning':
    'Sau khi bật lại, đơn thử phải đặt thành công trong 60 giây.',
  'reliability.check.checkoutRecovers.fail':
    'Dịch vụ đã chạy lại nhưng khách vẫn chưa đặt được hàng.',
  'reliability.check.checkoutRecovers.need': 'đơn được nhận',
  'reliability.check.readsAnswer503.label': 'Xem hàng báo lỗi rõ ràng',
  'reliability.check.readsAnswer503.meaning':
    'Khi kho dữ liệu dừng, trang xem hàng phải trả nhanh mã 503 (tạm ngừng) thay vì treo.',
  'reliability.check.readsAnswer503.fail':
    'Khách chờ mãi một trang không tải, hoặc gặp lỗi khó hiểu.',
  'reliability.check.readsAnswer503.need': 'mã 503',
  'reliability.check.searchFallsBack.label': 'Vẫn tìm kiếm được',
  'reliability.check.searchFallsBack.meaning':
    'Khi OpenSearch dừng, tìm kiếm vẫn phải trả kết quả lấy từ MongoDB.',
  'reliability.check.searchFallsBack.fail': 'Khách không tìm kiếm được khi OpenSearch dừng.',
  'reliability.check.searchFallsBack.need': 'có kết quả từ MongoDB',
  'reliability.check.searchReturns.label': 'Tìm kiếm quay lại OpenSearch',
  'reliability.check.searchReturns.meaning':
    'Sau khi bật lại, tìm kiếm phải dùng lại OpenSearch trong 60 giây.',
  'reliability.check.searchReturns.fail':
    'OpenSearch đã chạy nhưng tìm kiếm vẫn dùng đường dự phòng.',
  'reliability.check.searchReturns.need': 'quay lại trong 60 giây',
  'reliability.check.checkoutRefused.label': 'Đặt hàng báo lỗi rõ ràng',
  'reliability.check.checkoutRefused.meaning':
    'Khi dịch vụ này dừng, đơn mới phải bị từ chối bằng mã 503 (tạm ngừng).',
  'reliability.check.checkoutRefused.fail':
    'Đặt hàng bị treo, hoặc trả lời không đúng với thực tế.',
  'reliability.check.checkoutRefused.need': 'mã 503',
  'reliability.check.readsReportUnknownStock.label': 'Tồn kho hiện là chưa rõ',
  'reliability.check.readsReportUnknownStock.meaning':
    'Khi dịch vụ kho dừng, vẫn phải xem được sản phẩm và tồn kho được ghi là chưa rõ.',
  'reliability.check.readsReportUnknownStock.fail':
    'Khách không xem được hàng, hoặc thấy số tồn kho chưa được kiểm.',
  'reliability.check.readsReportUnknownStock.need': 'vẫn xem được, tồn kho chưa rõ',
  'reliability.check.otherServiceStaysFast.label': 'Luồng khác vẫn nhanh',
  'reliability.check.otherServiceStaysFast.meaning':
    'Đo một đường không phụ thuộc danh mục trong lúc danh mục bị chậm.',
  'reliability.check.otherServiceStaysFast.fail':
    'Một dịch vụ chậm đã kéo chậm cả các phần không liên quan.',
  'reliability.check.otherServiceStaysFast.need': 'không có request lỗi, p95 trong 500 ms',
  'reliability.check.otherInstancesTakeOver.label': 'Bản còn lại gánh thay',
  'reliability.check.otherInstancesTakeOver.meaning':
    'Đếm request lỗi trong lúc một bản đã chết và các bản khác vẫn phục vụ.',
  'reliability.check.otherInstancesTakeOver.fail': 'Khách gặp lỗi dù vẫn còn bản khác đang chạy.',
  'reliability.check.otherInstancesTakeOver.need': 'không có request lỗi',
  'reliability.check.orderStillUnpaid.label': 'Đơn vẫn chưa thanh toán',
  'reliability.check.orderStillUnpaid.meaning': 'Đọc lại đơn thử sau khi gửi các thông báo giả.',
  'reliability.check.orderStillUnpaid.fail':
    'Thông báo giả đã làm đổi trạng thái thanh toán của đơn.',
  'reliability.check.orderStillUnpaid.need': 'không đổi',
  'reliability.check.scaledOut.label': 'Đã thêm bản sao',
  'reliability.check.scaledOut.meaning': 'Khi tải cao, số bản sao sẵn sàng phải nhiều hơn lúc đầu.',
  'reliability.check.scaledOut.fail': 'Hệ thống không tự thêm sức khi đông khách.',
  'reliability.check.scaledOut.need': 'nhiều hơn lúc đầu',
  'reliability.check.drainCompletes.label': 'Đã dọn xong máy chủ',
  'reliability.check.drainCompletes.meaning':
    'Chuyển mọi thứ khỏi máy chủ phải kết thúc không lỗi.',
  'reliability.check.drainCompletes.fail': 'Việc bảo trì bị kẹt vì có phần không chuyển đi được.',
  'reliability.check.drainCompletes.need': 'kết thúc không lỗi',
  'reliability.check.podsRescheduled.label': 'Bản sao đã chuyển sang máy khác',
  'reliability.check.podsRescheduled.meaning':
    'Mỗi dịch vụ phải có lại 2 bản sẵn sàng trong 180 giây.',
  'reliability.check.podsRescheduled.fail': 'Hệ thống tiếp tục chạy với ít bản hơn dự kiến.',
  'reliability.check.podsRescheduled.need': 'mỗi dịch vụ 2 bản trong 180 giây',
  'reliability.check.previousVersionKeptServing.label': 'Bản cũ vẫn phục vụ',
  'reliability.check.previousVersionKeptServing.meaning':
    'Đếm request lỗi trong lúc phát hành bản hỏng.',
  'reliability.check.previousVersionKeptServing.fail': 'Khách gặp lỗi vì bản hỏng.',
  'reliability.check.previousVersionKeptServing.need': 'không có request lỗi',
  'reliability.check.rolloutUndoRestoresTemplate.label': 'Đã hoàn tác bản phát hành',
  'reliability.check.rolloutUndoRestoresTemplate.meaning':
    'Sau khi hoàn tác, cấu hình phải giống hệt trước khi phát hành bản hỏng.',
  'reliability.check.rolloutUndoRestoresTemplate.fail':
    'Hệ thống không chạy lại đúng bản trước đó.',
  'reliability.check.rolloutUndoRestoresTemplate.need': 'giống như trước',
  'reliability.check.previousImagesRunning.label': 'Mọi dịch vụ chạy bản cũ',
  'reliability.check.previousImagesRunning.meaning':
    'Sau lần phát hành hỏng, mọi dịch vụ phải về lại bản đang chạy trước đó.',
  'reliability.check.previousImagesRunning.fail': 'Có dịch vụ còn kẹt ở bản hỏng.',
  'reliability.check.previousImagesRunning.need': 'bản trước đó',
  'reliability.check.releaseRecordUnchanged.label': 'Sổ phát hành ghi đúng',
  'reliability.check.releaseRecordUnchanged.meaning':
    'Phiên bản được ghi lại vẫn phải là bản đang chạy tốt.',
  'reliability.check.releaseRecordUnchanged.fail': 'Lần quay lui sau sẽ về nhầm phiên bản.',
  'reliability.check.releaseRecordUnchanged.need': 'bản trước đó',
  'reliability.check.rollbackScriptRestoresPrevious.label': 'Quay lui được',
  'reliability.check.rollbackScriptRestoresPrevious.meaning':
    'Quay lui bằng tay phải đưa về đúng bản phát hành liền trước.',
  'reliability.check.rollbackScriptRestoresPrevious.fail':
    'Không có đường lui khi phát hành gặp sự cố.',
  'reliability.check.rollbackScriptRestoresPrevious.need': 'bản phát hành liền trước',
  'reliability.check.secondRollbackReturns.label': 'Trở lại bản hiện tại được',
  'reliability.check.secondRollbackReturns.meaning':
    'Quay lui lần thứ hai phải trở về bản đang chạy lúc đầu.',
  'reliability.check.secondRollbackReturns.fail':
    'Sau khi quay lui thì không đưa lại được bản hiện tại.',
  'reliability.check.secondRollbackReturns.need': 'bản hiện tại',
  'reliability.check.signInFailsClosed.label': 'Đăng nhập báo lỗi rõ ràng',
  'reliability.check.signInFailsClosed.meaning':
    'Khi Redis dừng, đăng nhập phải trả mã 503 (tạm ngừng) thay vì treo hoặc cho qua.',
  'reliability.check.signInFailsClosed.fail': 'Đăng nhập phản ứng khác mong đợi khi Redis dừng.',
  'reliability.check.signInFailsClosed.need': 'mã 503',
  'reliability.check.cartFailsClosed.label': 'Giỏ hàng báo lỗi rõ ràng',
  'reliability.check.cartFailsClosed.meaning':
    'Khi Redis dừng, giỏ hàng phải trả mã 503 (tạm ngừng) thay vì hiện giỏ trống hoặc sai.',
  'reliability.check.cartFailsClosed.fail': 'Giỏ hàng phản ứng khác mong đợi khi Redis dừng.',
  'reliability.check.cartFailsClosed.need': 'mã 503',
  'reliability.check.checkoutAccepted.label': 'Vẫn đặt được hàng',
  'reliability.check.checkoutAccepted.meaning':
    'Trong lúc hàng đợi sự kiện dừng, đơn mới vẫn phải được nhận.',
  'reliability.check.checkoutAccepted.fail': 'Hàng đợi sự kiện dừng làm khách không đặt được hàng.',
  'reliability.check.checkoutAccepted.need': 'đơn được nhận',
  'reliability.check.backlogGrows.label': 'Sự kiện được giữ lại',
  'reliability.check.backlogGrows.meaning':
    'Số sự kiện chờ gửi phải tăng, tức là được lưu lại để gửi sau.',
  'reliability.check.backlogGrows.fail':
    'Không thấy sự kiện nào được giữ lại trong lúc hàng đợi dừng.',
  'reliability.check.backlogGrows.need': 'nhiều hơn lúc đầu',
  'reliability.check.backlogDrains.label': 'Gửi hết sự kiện đã giữ',
  'reliability.check.backlogDrains.meaning': 'Sau khi bật lại, số sự kiện chờ gửi phải về 0.',
  'reliability.check.backlogDrains.fail': 'Sự kiện vẫn kẹt, các dịch vụ phía sau chưa nhận được.',
  'reliability.check.backlogDrains.need': 'về 0 trong 60 giây',
  'reliability.check.inFlightCompleted.label': 'Request đang xử lý được hoàn tất',
  'reliability.check.inFlightCompleted.meaning':
    '10 request đang chạy dở lúc tắt dịch vụ phải trả lời đủ cả 10.',
  'reliability.check.inFlightCompleted.fail':
    'Khách đang thao tác dở bị cắt ngang mỗi lần khởi động lại.',
  'reliability.check.inFlightCompleted.need': 'đủ 10 trên 10',
  'reliability.check.downtime.label': 'Thời gian gián đoạn ước tính',
  'reliability.check.downtime.meaning': 'Lấy số request lỗi chia cho số request gửi mỗi giây.',
  'reliability.check.downtime.fail': 'Khách bị gián đoạn lâu hơn mức chấp nhận khi thay bản.',
  'reliability.check.migrationsRerun.label': 'Migration chạy lại thành công',
  'reliability.check.migrationsRerun.meaning':
    'Áp dụng lại toàn bộ thay đổi database phải kết thúc không lỗi.',
  'reliability.check.migrationsRerun.fail':
    'Chạy lại migration bị lỗi, lần phát hành sau có thể kẹt.',
  'reliability.check.migrationsRerun.need': 'kết thúc không lỗi',
  'reliability.check.rowCountsMatch.label': 'Số dòng khớp nhau',
  'reliability.check.rowCountsMatch.meaning':
    'So số dòng của mọi bảng giữa bản gốc và bản khôi phục.',
  'reliability.check.rowCountsMatch.fail': 'Bản khôi phục thiếu hoặc thừa dữ liệu.',
  'reliability.check.rowCountsMatch.need': 'mọi bảng bằng nhau',
  'reliability.check.forgeryRejected.label': 'Thông báo giả bị từ chối',
  'reliability.check.forgeryRejected.meaning':
    'Mọi thông báo sai chữ ký phải bị từ chối bằng mã 401.',
  'reliability.check.forgeryRejected.fail': 'Kẻ gian có thể báo đã thanh toán mà không trả tiền.',
  'reliability.check.forgeryRejected.need': 'tất cả bị từ chối bằng mã 401',
  'reliability.check.allRefused.label': 'Token giả bị từ chối',
  'reliability.check.allRefused.meaning':
    '20 token giả gọi vào trang quản trị phải bị từ chối cả 20.',
  'reliability.check.allRefused.fail': 'Có lượt gọi giả không bị từ chối đúng cách.',
  'reliability.check.allRefused.need': 'đủ 20 trên 20',
  'reliability.check.rejected.label': 'Mã trả lời',
  'reliability.check.rejected.meaning': 'Máy chủ phải trả mã 413 (nội dung quá lớn).',
  'reliability.check.rejected.fail': 'Request quá lớn không bị chặn đúng cách.',
  'reliability.check.rejected.need': 'mã 413',
  'reliability.check.stalledConnectionsClosed.label': 'Kết nối treo bị ngắt',
  'reliability.check.stalledConnectionsClosed.meaning':
    '100 kết nối cố tình gửi dở phải bị ngắt trong 15 giây.',
  'reliability.check.stalledConnectionsClosed.fail':
    'Kẻ phá có thể giữ kết nối mãi và chiếm chỗ của khách.',
  'reliability.check.stalledConnectionsClosed.need': 'đủ 100 trong 15 giây',
  'reliability.metric.requests': 'Tổng số request đã gửi',
  'reliability.metric.failures': 'Số request lỗi',
  'reliability.metric.errorRatePct': 'Tỷ lệ lỗi (%)',
  'reliability.metric.rps': 'Request mỗi giây, trung bình',
  'reliability.metric.p95Ms': 'Độ trễ p95 (ms)',
  'reliability.metric.p99Ms': 'Độ trễ p99 (ms)',
  'reliability.metric.highestPassingRps': 'Mức tải cao nhất còn đạt (request/giây)',
  'reliability.metric.recoverySeconds': 'Thời gian phục hồi (giây)',
  'reliability.metric.failuresDuringOutage': 'Request lỗi trong lúc sự cố',
  'reliability.metric.failuresDuringRestart': 'Request lỗi trong lúc khởi động lại',
  'reliability.metric.failuresDuringFault': 'Request lỗi trong lúc bơm lỗi',
  'reliability.metric.buyers': 'Số người mua cùng lúc',
  'reliability.metric.sold': 'Số đơn đặt được',
  'reliability.metric.stock': 'Số hàng có lúc đầu',
  'reliability.metric.attempts': 'Số lần gửi',
  'reliability.metric.distinctOrders': 'Số đơn khác nhau',
  'reliability.metric.deliveries': 'Số thông báo đã gửi',
  'reliability.metric.rejected': 'Số thông báo bị từ chối',
  'reliability.metric.accepted': 'Số thông báo được nhận',
  'reliability.metric.refused': 'Số lượt bị từ chối',
  'reliability.metric.restarts': 'Số lần khởi động lại',
  'reliability.metric.slowP95Ms': 'Độ trễ p95 của dịch vụ bị chậm (ms)',
  'reliability.metric.bystanderP95Ms': 'Độ trễ p95 của luồng khác (ms)',
  'reliability.metric.tables': 'Số bảng đã so',
  'reliability.metric.rows': 'Số dòng đã so',
  'reliability.metric.peakCpuPct': 'CPU cao nhất (%)',
  'reliability.metric.replicasBefore': 'Số bản sao lúc đầu',
  'reliability.metric.replicasAfter': 'Số bản sao lúc sau',
  'reliability.metric.stuckPods': 'Số bản của phiên bản hỏng',
  'reliability.metric.podsEvicted': 'Số bản đã chuyển đi',
  'reliability.metric.inFlight': 'Số request đang xử lý',
  'reliability.metric.completed': 'Số request hoàn tất',
  'reliability.metric.readySeconds': 'Thời gian đến khi sẵn sàng (giây)',
  'reliability.metric.estimatedDowntimeSeconds': 'Thời gian gián đoạn ước tính (giây)',
  'reliability.metric.backupAndRestoreSeconds': 'Thời gian sao lưu và khôi phục (giây)',
  'reliability.metric.bytes': 'Kích thước request (byte)',
  'reliability.metric.stalledConnections': 'Số kết nối treo',
  'reliability.metric.closedByServer': 'Số kết nối bị máy chủ ngắt',
  'reliability.metric.backlogPeakRows': 'Số sự kiện chờ nhiều nhất',
  'reliability.metric.drainSeconds': 'Thời gian gửi hết sự kiện (giây)',
  'reliability.check.targetsStressed.label': 'Bản dịch vụ bị ép tải đúng mức',
  'reliability.check.targetsStressed.meaning':
    'Mọi bản của các dịch vụ đã chọn phải đo được là đã chịu mức ép CPU hoặc bộ nhớ.',
  'reliability.check.targetsStressed.fail':
    'Áp lực không tới được mọi bản, nên lần chạy này chưa chứng minh được nhiều.',
  'reliability.check.targetsStressed.need': 'mọi bản đã chọn',
  'reliability.metric.rateLimited': 'Request bị giới hạn tốc độ từ chối',
  'reliability.metric.instance.cpuCores': 'Số nhân CPU đã dùng: {name} ({instance})',
  'reliability.metric.instance.memoryPct': 'Bộ nhớ đã dùng, % giới hạn: {name} ({instance})',
  'reliability.check.workloadCompleted.label': 'Tác vụ nặng hoàn tất',
  'reliability.check.workloadCompleted.meaning':
    'Ít nhất một tác vụ ảnh phải chạy xong ở worker cô lập.',
  'reliability.check.workloadCompleted.fail': 'Không có tác vụ nào hoàn tất ở workload-lab.',
  'reliability.check.workloadCompleted.need': 'ít nhất 1 tác vụ',
  'reliability.check.backpressureTriggered.label': 'Từ chối quá tải bằng 503',
  'reliability.check.backpressureTriggered.meaning':
    'Khi hàng đợi đầy, request dư phải bị từ chối rõ ràng bằng mã 503.',
  'reliability.check.backpressureTriggered.fail':
    'Hàng đợi không xả tải rõ ràng bằng mã 503.',
  'reliability.check.backpressureTriggered.need': 'ít nhất 1 lượt 503',
  'reliability.check.queueDrains.label': 'Hàng đợi xả sạch sau đợt tải',
  'reliability.check.queueDrains.meaning':
    'Số tác vụ chờ và đang chạy phải về 0 trong 60 giây sau đợt tải.',
  'reliability.check.queueDrains.fail': 'Vẫn còn tác vụ kẹt trong hàng đợi sau đợt tải.',
  'reliability.check.queueDrains.need': 'còn 0 trong 60 giây',
  'reliability.metric.workloadCompleted': 'Số tác vụ nặng hoàn tất',
  'reliability.metric.workloadRemaining': 'Số tác vụ còn chờ hoặc đang chạy',
  'reliability.metric.labServerErrors': 'Số lỗi 5xx ở workload-lab',
  'reliability.metric.submitted': 'Số tác vụ đã gửi',
  'reliability.metric.rejected503': 'Số tác vụ bị từ chối 503',
  'reliability.metric.queueRemaining': 'Số tác vụ còn lại trong hàng đợi',
} as const
