import type { Locale } from '@/i18n/types'

export type LegalDocumentId = 'terms' | 'privacy' | 'returns'

export interface LegalDocument {
  title: string
  sections: { heading: string; body: string }[]
}

export const LEGAL_DOCUMENTS: Record<LegalDocumentId, Record<Locale, LegalDocument>> = {
  terms: {
    en: {
      title: 'Terms of sale',
      sections: [
        {
          heading: 'Who sells to you',
          body: 'CommerceLab Retail sells and ships its own backpacks, water bottles and travel accessories. [OWNER TO CONFIRM: legal entity name, registered address, tax code and contact details]',
        },
        {
          heading: 'Prices and shipping',
          body: 'Prices are in Vietnamese dong and include 10% VAT. Standard shipping costs 30,000 VND per order and is free when the discounted merchandise is at least 1,000,000 VND.',
        },
        {
          heading: 'Cancelling an order',
          body: 'An order cancelled before it is handed to the courier is refunded in full, including shipping.',
        },
        {
          heading: 'Disputes and governing law',
          body: '[OWNER TO CONFIRM: governing law, how to complain, response times and dispute resolution]',
        },
      ],
    },
    vi: {
      title: 'Điều khoản bán hàng',
      sections: [
        {
          heading: 'Người bán',
          body: 'CommerceLab Retail tự bán và giao ba lô, bình nước và phụ kiện du lịch của mình. [OWNER TO CONFIRM: tên pháp nhân, địa chỉ đăng ký, mã số thuế và thông tin liên hệ]',
        },
        {
          heading: 'Giá và phí giao hàng',
          body: 'Giá tính bằng đồng Việt Nam và đã gồm 10% thuế GTGT. Phí giao hàng tiêu chuẩn là 30.000 đồng mỗi đơn, miễn phí khi tiền hàng sau giảm giá từ 1.000.000 đồng.',
        },
        {
          heading: 'Hủy đơn',
          body: 'Đơn hủy trước khi bàn giao cho đơn vị vận chuyển được hoàn toàn bộ tiền, gồm cả phí giao hàng.',
        },
        {
          heading: 'Tranh chấp và luật áp dụng',
          body: '[OWNER TO CONFIRM: luật áp dụng, cách khiếu nại, thời hạn phản hồi và giải quyết tranh chấp]',
        },
      ],
    },
  },
  privacy: {
    en: {
      title: 'Privacy',
      sections: [
        {
          heading: 'What we keep',
          body: 'Your name, email, phone number, delivery addresses and order history. [OWNER TO CONFIRM: legal basis, purposes and any sharing with carriers or payment providers]',
        },
        {
          heading: 'Deleting your account',
          body: 'You can delete your account from the account security page. Your name, email, phone number and address book are then anonymised and you can no longer sign in.',
        },
        {
          heading: 'What stays after deletion',
          body: 'Orders, payment transactions, ledger entries and audit logs are kept for 10 years.',
        },
        {
          heading: 'Your rights and contact',
          body: '[OWNER TO CONFIRM: rights of access and correction, cookies, and the privacy contact]',
        },
      ],
    },
    vi: {
      title: 'Quyền riêng tư',
      sections: [
        {
          heading: 'Dữ liệu chúng tôi lưu',
          body: 'Họ tên, email, số điện thoại, địa chỉ giao hàng và lịch sử đơn hàng của bạn. [OWNER TO CONFIRM: cơ sở pháp lý, mục đích và việc chia sẻ với đơn vị vận chuyển hoặc thanh toán]',
        },
        {
          heading: 'Xóa tài khoản',
          body: 'Bạn có thể xóa tài khoản ở trang bảo mật tài khoản. Khi đó họ tên, email, số điện thoại và sổ địa chỉ được ẩn danh và bạn không đăng nhập được nữa.',
        },
        {
          heading: 'Dữ liệu còn lại sau khi xóa',
          body: 'Đơn hàng, giao dịch thanh toán, bút toán sổ cái và nhật ký kiểm toán được lưu 10 năm.',
        },
        {
          heading: 'Quyền của bạn và liên hệ',
          body: '[OWNER TO CONFIRM: quyền truy cập và chỉnh sửa, cookie và đầu mối liên hệ về quyền riêng tư]',
        },
      ],
    },
  },
  returns: {
    en: {
      title: 'Returns and refunds',
      sections: [
        {
          heading: 'Return window',
          body: 'You can ask to return delivered items within 7 days. [OWNER TO CONFIRM: excluded products and the condition items must be in]',
        },
        {
          heading: 'Change of mind',
          body: 'You pay the return shipping. An item that passes inspection is refunded at the amount you paid for it, after discounts. The original shipping fee is not refunded.',
        },
        {
          heading: 'Our mistake',
          body: 'If the item is wrong or defective we pay the return shipping and refund it in full. When the whole order is returned for this reason, the original shipping fee is refunded too.',
        },
        {
          heading: 'When you get your money',
          body: '[OWNER TO CONFIRM: refund method and how many days it takes]',
        },
      ],
    },
    vi: {
      title: 'Đổi trả và hoàn tiền',
      sections: [
        {
          heading: 'Thời hạn trả hàng',
          body: 'Bạn có thể yêu cầu trả hàng đã nhận trong vòng 7 ngày. [OWNER TO CONFIRM: sản phẩm không được trả và tình trạng hàng yêu cầu]',
        },
        {
          heading: 'Đổi ý',
          body: 'Bạn chịu phí gửi trả. Sản phẩm đạt kiểm tra được hoàn đúng số tiền bạn đã trả sau giảm giá. Phí giao hàng ban đầu không được hoàn.',
        },
        {
          heading: 'Lỗi từ cửa hàng',
          body: 'Nếu hàng sai hoặc lỗi, chúng tôi chịu phí gửi trả và hoàn đủ tiền hàng. Khi trả cả đơn vì lý do này, phí giao hàng ban đầu cũng được hoàn.',
        },
        {
          heading: 'Khi nào nhận lại tiền',
          body: '[OWNER TO CONFIRM: hình thức hoàn tiền và số ngày xử lý]',
        },
      ],
    },
  },
}
