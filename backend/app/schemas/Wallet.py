from pydantic import BaseModel, ConfigDict



class WalletSchema(BaseModel):
    model_config = ConfigDict(extra="ignore")
    address: str
    private_key: str