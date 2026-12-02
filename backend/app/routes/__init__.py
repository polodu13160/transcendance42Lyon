from app.routes.auth.auth import routerAuth
import app.routes.auth.logout
import app.routes.auth.login
import app.routes.auth.register
import app.routes.auth.verify_token

from app.routes.collections.collections import routerCollections
import app.routes.collections.completed_franchises
import app.routes.collections.filter_all
import app.routes.collections.filter_me
import app.routes.collections.sell_card

from app.routes.packs.packs import routerPacks
import app.routes.packs.buy_pack
import app.routes.packs.check_free_packs
import app.routes.packs.free_packs

from app.routes.market.market import routerMarkets
import app.routes.market.auction
import app.routes.market.auctionning
import app.routes.market.market_list

from app.auth.oauth.oauth import routerOAuth