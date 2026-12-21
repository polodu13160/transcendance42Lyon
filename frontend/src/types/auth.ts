export interface User {

    id_user: number,
    last_name: string,
    first_name: string,
    nick_name: string,
    date_created: string,
    address_wallet: string | null,
    date_free_pack: string,
    user_email: string,
}

export interface UserAuth {

    user: User,
    access_token: string | null,
    token_type: string
}

export interface RegisterRequest {
    last_name: string,
    first_name: string,
    nick_name: string,
    user_email: string,
    password: string
}
