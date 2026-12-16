export interface BrowseFilterParams {
    franchise: string | undefined;
    name: string | undefined;
    way: string;
    is_dlc: boolean | undefined;
    genre: string | undefined;
    colors: number | undefined;
    limit: number;
    offset: number;
}