from app.routes.auth.auth import routerAuth
import app.routes.auth.logout
import app.routes.auth.login
import app.routes.auth.register
import app.routes.auth.verify_token
import app.routes.auth.email_check
import app.routes.auth.resend_mail
import app.routes.auth.two_factors
import app.routes.auth.resend_2FA

from app.routes.collections.collections import routerCollections
import app.routes.collections.completed_franchises
import app.routes.collections.filter_all
import app.routes.collections.filter_me
import app.routes.collections.sell_card
import app.routes.collections.favorites

from app.routes.packs.packs import routerPacks
import app.routes.packs.buy_pack
import app.routes.packs.check_free_packs
import app.routes.packs.free_packs

from app.routes.market.market import routerMarkets
import app.routes.market.auction
import app.routes.market.auctionning
import app.routes.market.market_list

from app.routes.gdpr.data_requests import routerGDPR

from app.routes.oauth2.oauth2 import routerOAuth
import app.routes.oauth2

from app.routes.profile.profile import routerProfile
import app.routes.profile.connected
import app.routes.profile.user

from app.routes.wallet.wallet_to_name import routerWallet, wallet_to_nickname

from app.routes.user_management.user_management import routerManage
import app.routes.user_management

from app.routes.following.following import routerFollowing
import app.routes.following
